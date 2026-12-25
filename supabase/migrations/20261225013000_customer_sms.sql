-- Messages to customers: a confirmation when they are booked and a reminder
-- the evening before. Each one costs the site money, so the site
-- administrator decides per salon; owners have no right to these columns.
alter table public.salons
  add column confirmation_sms boolean not null default true,
  add column reminder_sms boolean not null default true;

-- When the reminder left. Empty again if the appointment needs a new one.
alter table public.appointments add column reminded_at timestamptz;

create index appointments_to_remind_idx on public.appointments (starts_at)
  where kind = 'appointment' and status = 'booked' and reminded_at is null;

-- Hands out the appointments to remind and marks them in the same step, so
-- that two runs at once never write to the same customer twice.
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
  salon_name text,
  salon_slug text
)
language sql volatile security invoker set search_path = ''
as $$
  with due as (
    select a.id, c.phone, s.name, s.slug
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
    order by a.starts_at
    limit p_limit
    for update of a skip locked
  )
  update public.appointments a
  set reminded_at = now()
  from due
  where a.id = due.id
  returning a.id, a.starts_at, due.phone, due.name, due.slug
$$;

-- It returns phone numbers: only our server may call it.
revoke execute on function public.claim_reminders(timestamptz, timestamptz, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.claim_reminders(timestamptz, timestamptz, timestamptz, integer)
  to service_role;
