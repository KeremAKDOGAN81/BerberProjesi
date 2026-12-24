-- Books an appointment and stores the phone in one transaction.
-- The caller (our server) has already checked that the time is on offer; this
-- function guards what simultaneous requests could otherwise break.
create function public.book_appointment(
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
    where id = p_salon_id and subscription_active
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

-- Only our server may book.
revoke execute on function public.book_appointment(uuid, uuid, uuid, timestamptz, text, text)
  from public, anon, authenticated;
grant execute on function public.book_appointment(uuid, uuid, uuid, timestamptz, text, text)
  to service_role;
