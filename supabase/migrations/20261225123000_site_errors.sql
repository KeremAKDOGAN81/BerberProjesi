-- What went wrong on the server, for the site administrator. The same problem
-- is one row with a count. Holds no customer details: the server cleans the
-- message and does not pass on what the visitor sent.
create table public.site_errors (
  id uuid primary key default gen_random_uuid(),
  -- The page or job, and what it was doing.
  place text not null check (length(place) between 1 and 200),
  kind text not null check (length(kind) between 1 and 40),
  message text not null check (length(message) between 1 and 300),
  times integer not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  unique (place, kind, message)
);

-- No policies on purpose: only the server may touch this table.
alter table public.site_errors enable row level security;
revoke all on public.site_errors from anon, authenticated;
grant select, insert, update, delete on public.site_errors to service_role;

-- True when the list was empty until now: then someone has to be told.
create function public.record_site_error(
  p_place text, p_kind text, p_message text
)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  max_rows constant integer := 100;
  was_empty boolean;
begin
  -- One at a time, so that only one of many at once is the first.
  perform pg_advisory_xact_lock(hashtextextended('site-errors', 0));
  delete from public.site_errors where last_at < now() - interval '30 days';
  was_empty := not exists (select 1 from public.site_errors);

  update public.site_errors set times = times + 1, last_at = now()
    where place = p_place and kind = p_kind and message = p_message;
  if not found and (select count(*) from public.site_errors) < max_rows then
    insert into public.site_errors (place, kind, message)
      values (p_place, p_kind, p_message);
  end if;
  return was_empty;
end
$$;

-- Only our server.
revoke execute on function public.record_site_error(text, text, text)
  from public, anon, authenticated;
grant execute on function public.record_site_error(text, text, text)
  to service_role;
