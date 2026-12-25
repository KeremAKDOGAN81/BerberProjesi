-- The last day a salon has paid for; empty for no end. That day still counts.
-- The site administrator sets it. Nothing has to run at midnight: whoever asks
-- for a new appointment after that day is refused here. Below are the three
-- functions that looked at subscription_active alone, otherwise unchanged.
alter table public.salons add column subscription_ends_on date;

create or replace function public.book_appointment(
  p_salon_id uuid,
  p_staff_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_phone text
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  max_active constant integer := 2;
  new_id uuid;
begin
  -- The row lock makes a subscription change wait until this booking is done.
  perform 1 from public.salons
    where id = p_salon_id
      and subscription_active
      and (subscription_ends_on is null or subscription_ends_on
        >= (now() at time zone 'Europe/Istanbul')::date)
    for share;
  if not found then
    raise exception 'salon_closed';
  end if;

  -- One booking at a time per phone and salon, so the count below holds.
  perform pg_advisory_xact_lock(
    hashtextextended(p_salon_id::text || p_phone, 0)
  );
  if (
    select count(*)
    from public.appointment_contacts c
    join public.appointments a on a.id = c.appointment_id
    where c.salon_id = p_salon_id
      and c.phone = p_phone
      and a.status = 'booked'
      and a.starts_at > now()
  ) >= max_active then
    raise exception 'limit_reached';
  end if;

  insert into public.appointments
    (salon_id, staff_id, service_id, starts_at, customer_name)
  values
    (p_salon_id, p_staff_id, p_service_id, p_starts_at, p_customer_name)
  returning id into new_id;

  insert into public.appointment_contacts (appointment_id, salon_id, phone)
  values (new_id, p_salon_id, p_phone);

  return new_id;
end
$$;

create or replace function public.add_appointment(
  p_salon_id uuid,
  p_staff_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_customer_name text,
  p_phone text default null
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  new_id uuid;
begin
  perform 1 from public.salons
    where id = p_salon_id
      and subscription_active
      and (subscription_ends_on is null or subscription_ends_on
        >= (now() at time zone 'Europe/Istanbul')::date)
    for share;
  if not found then
    raise exception 'salon_closed';
  end if;

  perform 1
    from public.staff_services ss
    join public.staff st on st.id = ss.staff_id
    join public.services sv on sv.id = ss.service_id
    where ss.salon_id = p_salon_id
      and ss.staff_id = p_staff_id
      and ss.service_id = p_service_id
      and st.is_active and st.is_bookable and sv.is_active;
  if not found then
    raise exception 'not_offered';
  end if;

  insert into public.appointments
    (salon_id, staff_id, service_id, starts_at, customer_name)
  values
    (p_salon_id, p_staff_id, p_service_id, p_starts_at, p_customer_name)
  returning id into new_id;

  if p_phone is not null then
    insert into public.appointment_contacts (appointment_id, salon_id, phone)
    values (new_id, p_salon_id, p_phone);
  end if;
  return new_id;
end
$$;

create or replace function public.claim_reminders(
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
  returning a.id, a.starts_at, due.phone, due.name, due.slug
$$;
