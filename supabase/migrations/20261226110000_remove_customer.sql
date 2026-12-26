-- Takes a customer's name and number out of a salon's records when they ask
-- for it. The appointments themselves stay, without a person, so that the
-- income of past months does not change.
--
-- The customer is the one that appointment belongs to: everyone on the same
-- number, or everyone of the same name where there is no number, just as in
-- the search. Returns how many appointments were cleared; 0 when there is no
-- such customer.
create function public.remove_customer(
  p_salon_id uuid, p_appointment_id uuid, p_now timestamptz
)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  wanted_phone text;
  wanted_name text;
  ids uuid[];
begin
  select c.phone, private.plain_name(a.customer_name)
    into wanted_phone, wanted_name
    from public.appointments a
    left join public.appointment_contacts c on c.appointment_id = a.id
    where a.id = p_appointment_id and a.salon_id = p_salon_id
      and a.kind = 'appointment' and a.customer_removed_at is null;
  if not found then
    return 0;
  end if;

  select array_agg(a.id) into ids
    from public.appointments a
    left join public.appointment_contacts c on c.appointment_id = a.id
    where a.salon_id = p_salon_id and a.kind = 'appointment'
      and a.customer_removed_at is null
      and case when wanted_phone is not null
        then c.phone = wanted_phone
        else c.phone is null
          and private.plain_name(a.customer_name) = wanted_name
      end;
  perform from public.appointments a where a.id = any(ids) for update;

  -- The salon still has to know who is coming.
  if exists (
    select from public.appointments a
    where a.id = any(ids) and a.status = 'booked' and a.ends_at > p_now
  ) then
    raise exception 'has_upcoming';
  end if;

  delete from public.appointment_contacts c where c.appointment_id = any(ids);
  update public.appointments a
    set customer_name = 'Silinmiş müşteri', customer_removed_at = p_now
    where a.id = any(ids);
  return cardinality(ids);
end
$$;

-- Only our server, after checking that the caller owns the salon.
revoke execute on function
  public.remove_customer(uuid, uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function
  public.remove_customer(uuid, uuid, timestamptz) to service_role;
