-- A code that was typed in no longer counts against the internet address it
-- was asked from. Phone companies give one address to many people at once, and
-- real customers must not use up each other's codes. Whoever writes down
-- numbers that are not theirs never gets to type a code and stays limited.
-- Everything else is as before.
create or replace function public.create_phone_code(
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
        and used_at is null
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
