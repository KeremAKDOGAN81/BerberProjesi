-- One-time SMS codes. The code itself is never stored, only a keyed hash made
-- by our server. All limits are enforced here so parallel requests cannot
-- slip past them.

create table public.phone_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null check (phone ~ '^\+905[0-9]{9}$'),
  purpose text not null check (purpose in ('booking', 'cancel', 'panel')),
  code_hash text not null,
  -- Hash of the sender's internet address.
  requester_hash text not null,
  failed_attempts integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '5 minutes',
  used_at timestamptz
);
create index phone_codes_phone_idx
  on public.phone_codes (phone, created_at desc);
create index phone_codes_requester_idx
  on public.phone_codes (requester_hash, created_at desc);
create index phone_codes_created_idx on public.phone_codes (created_at);

-- No policies on purpose: only the server may touch this table.
alter table public.phone_codes enable row level security;
revoke all on public.phone_codes from anon, authenticated;
grant select, insert, update, delete on public.phone_codes to service_role;

-- Returns 'ok', 'wait' (asked again within a minute) or 'too_many'.
create function public.create_phone_code(
  p_phone text,
  p_purpose text,
  p_code_hash text,
  p_requester_hash text
)
returns text
language plpgsql security invoker set search_path = ''
as $$
begin
  -- Always phone first, then requester, so two calls cannot deadlock.
  perform pg_advisory_xact_lock(hashtextextended('code-phone' || p_phone, 0));
  perform pg_advisory_xact_lock(
    hashtextextended('code-requester' || p_requester_hash, 0)
  );

  -- Nothing older than a day is needed for the limits.
  delete from public.phone_codes where created_at < now() - interval '1 day';

  if exists (
    select 1 from public.phone_codes
    where phone = p_phone and created_at > now() - interval '1 minute'
  ) then
    return 'wait';
  end if;

  if (select count(*) from public.phone_codes
      where phone = p_phone and created_at > now() - interval '1 hour') >= 5
    or (select count(*) from public.phone_codes
      where phone = p_phone) >= 10
    or (select count(*) from public.phone_codes
      where requester_hash = p_requester_hash
        and created_at > now() - interval '1 hour') >= 20
  then
    return 'too_many';
  end if;

  -- Only the newest code works.
  update public.phone_codes set expires_at = now()
    where phone = p_phone and purpose = p_purpose
      and used_at is null and expires_at > now();

  insert into public.phone_codes (phone, purpose, code_hash, requester_hash)
  values (p_phone, p_purpose, p_code_hash, p_requester_hash);
  return 'ok';
end
$$;

-- Returns 'ok', 'wrong' or 'expired' (no usable code: too old, already used,
-- or guessed wrong five times). A code works once.
create function public.use_phone_code(
  p_phone text,
  p_purpose text,
  p_code_hash text
)
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  max_attempts constant integer := 5;
  code public.phone_codes;
begin
  -- Parallel guesses queue up here, so each one is counted.
  perform pg_advisory_xact_lock(hashtextextended('code-phone' || p_phone, 0));

  select * into code from public.phone_codes
    where phone = p_phone and purpose = p_purpose
      and used_at is null and expires_at > now()
      and failed_attempts < max_attempts
    order by created_at desc
    limit 1;
  if not found then
    return 'expired';
  end if;

  if code.code_hash = p_code_hash then
    update public.phone_codes set used_at = now() where id = code.id;
    return 'ok';
  end if;

  update public.phone_codes set failed_attempts = failed_attempts + 1
    where id = code.id;
  return case when code.failed_attempts + 1 >= max_attempts
    then 'expired' else 'wrong' end;
end
$$;

revoke execute on function
  public.create_phone_code(text, text, text, text),
  public.use_phone_code(text, text, text)
  from public, anon, authenticated;
grant execute on function
  public.create_phone_code(text, text, text, text),
  public.use_phone_code(text, text, text)
  to service_role;
