-- How many SMS went out, by day, salon and reason, and the most that may go
-- out in one day. Holds no numbers and no texts.
create table public.sms_usage (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  -- Empty for what belongs to no salon: sign-in codes and word of problems.
  salon_id uuid references public.salons (id) on delete cascade,
  kind text not null check (kind in (
    'code', 'confirmation', 'reminder', 'change', 'team', 'panel_code', 'alert'
  )),
  sent integer not null check (sent >= 0),
  unique nulls not distinct (salon_id, day, kind)
);
create index sms_usage_day_idx on public.sms_usage (day);

create table public.sms_settings (
  -- One row only.
  id boolean primary key default true check (id),
  daily_limit integer not null default 300
    check (daily_limit between 0 and 100000)
);
insert into public.sms_settings default values;

-- No policies on purpose: only the server may touch these tables.
alter table public.sms_usage enable row level security;
alter table public.sms_settings enable row level security;
revoke all on public.sms_usage, public.sms_settings from anon, authenticated;
grant select, insert, update, delete on public.sms_usage to service_role;
grant select, update on public.sms_settings to service_role;

-- Counts an SMS that is about to go out. False when the day's limit is used
-- up, and then it must not go. With p_parts 0 it only asks.
create function public.claim_sms(
  p_salon_id uuid, p_kind text, p_day date, p_parts integer
)
returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  daily integer;
  used bigint;
  codes bigint;
  wanted constant integer := greatest(p_parts, 1);
begin
  -- One at a time, or many at once would all find the last place free.
  perform pg_advisory_xact_lock(hashtextextended('sms-usage', 0));

  -- The way into the panel stays open, and so does word of a problem. Both
  -- have limits of their own.
  if p_kind not in ('panel_code', 'alert') then
    select s.daily_limit into strict daily from public.sms_settings s;
    select coalesce(sum(u.sent), 0),
        coalesce(sum(u.sent) filter (where u.kind = 'code'), 0)
      into used, codes
      from public.sms_usage u where u.day = p_day;
    -- Anyone can ask for codes. Half is left for messages about appointments.
    if used + wanted > daily
      or (p_kind = 'code' and (codes + wanted) * 2 > daily)
    then
      return false;
    end if;
  end if;

  if p_parts > 0 then
    insert into public.sms_usage as u (salon_id, day, kind, sent)
      values (p_salon_id, p_day, p_kind, p_parts)
      on conflict (salon_id, day, kind)
      do update set sent = u.sent + excluded.sent;
  end if;
  return true;
end
$$;

-- Gives back one that could not be sent after all.
create function public.release_sms(
  p_salon_id uuid, p_kind text, p_day date, p_parts integer
)
returns void
language sql volatile security invoker set search_path = ''
as $$
  update public.sms_usage set sent = greatest(sent - p_parts, 0)
  where salon_id is not distinct from p_salon_id
    and day = p_day and kind = p_kind
$$;

-- Added up here, because the API returns at most 1000 rows.
create function public.sms_totals(p_from date, p_to date)
returns table (salon_id uuid, kind text, sent bigint)
language sql stable security invoker set search_path = ''
as $$
  select u.salon_id, u.kind, sum(u.sent)
  from public.sms_usage u
  where u.day >= p_from and u.day < p_to
  group by u.salon_id, u.kind
$$;

-- As before, and now says which salon it is.
drop function public.claim_reminders(
  timestamptz, timestamptz, timestamptz, integer
);
create function public.claim_reminders(
  p_from timestamptz,
  p_to timestamptz,
  -- Whoever booked after this has only just heard about it.
  p_booked_before timestamptz,
  p_limit integer default 100
)
returns table (
  appointment_id uuid,
  starts_at timestamptz,
  phone text,
  salon_id uuid,
  salon_name text,
  salon_slug text
)
language sql volatile security invoker set search_path = ''
as $$
  with due as (
    select a.id, c.phone, s.id as salon_id, s.name, s.slug
    from public.appointments a
    join public.appointment_contacts c on c.appointment_id = a.id
    join public.salons s on s.id = a.salon_id
    where a.kind = 'appointment'
      and a.status = 'booked'
      and a.reminded_at is null
      and a.starts_at >= p_from
      and a.starts_at < p_to
      and a.created_at < p_booked_before
      and s.reminder_sms
      and s.subscription_active
      and (s.subscription_ends_on is null or s.subscription_ends_on
        >= (now() at time zone 'Europe/Istanbul')::date)
    order by a.starts_at
    limit p_limit
    for update of a skip locked
  )
  update public.appointments a
  set reminded_at = now()
  from due
  where a.id = due.id
  returning a.id, a.starts_at, due.phone, due.salon_id, due.name, due.slug
$$;

-- Only our server.
revoke execute on function
  public.claim_sms(uuid, text, date, integer),
  public.release_sms(uuid, text, date, integer),
  public.sms_totals(date, date),
  public.claim_reminders(timestamptz, timestamptz, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function
  public.claim_sms(uuid, text, date, integer),
  public.release_sms(uuid, text, date, integer),
  public.sms_totals(date, date),
  public.claim_reminders(timestamptz, timestamptz, timestamptz, integer)
  to service_role;
