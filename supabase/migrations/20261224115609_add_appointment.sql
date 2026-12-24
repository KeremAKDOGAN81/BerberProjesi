-- An appointment the salon owner enters in the panel. Unlike
-- book_appointment it has no limit per phone, the phone is optional, and the
-- owner may choose times outside the usual hours. Overlaps are still refused
-- by the constraint on the table.
create function public.add_appointment(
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
    where id = p_salon_id and subscription_active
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

-- Only our server may call it, after checking that the caller is the owner.
revoke execute on function public.add_appointment(uuid, uuid, uuid, timestamptz, text, text)
  from public, anon, authenticated;
grant execute on function public.add_appointment(uuid, uuid, uuid, timestamptz, text, text)
  to service_role;
