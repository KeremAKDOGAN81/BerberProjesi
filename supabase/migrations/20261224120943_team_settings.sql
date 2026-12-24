-- Each function replaces one whole form's worth of settings, so a failure
-- half way leaves the old settings in place. Only our server may call them,
-- after checking that the caller owns the salon.

create function public.set_salon_hours(p_salon_id uuid, p_hours jsonb)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  -- Two saves at once wait for each other.
  perform 1 from public.salons where id = p_salon_id for update;
  delete from public.salon_hours where salon_id = p_salon_id;
  insert into public.salon_hours (salon_id, weekday, opens_at, closes_at)
  select p_salon_id, h.weekday, h.opens_at, h.closes_at
  from jsonb_to_recordset(p_hours)
    as h(weekday smallint, opens_at time, closes_at time);
end
$$;

create function public.set_staff_hours(
  p_salon_id uuid, p_staff_id uuid, p_hours jsonb
)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  perform 1 from public.staff
    where id = p_staff_id and salon_id = p_salon_id for update;
  delete from public.staff_hours
    where salon_id = p_salon_id and staff_id = p_staff_id;
  insert into public.staff_hours
    (salon_id, staff_id, weekday, is_off, opens_at, closes_at)
  select p_salon_id, p_staff_id, h.weekday, h.is_off, h.opens_at, h.closes_at
  from jsonb_to_recordset(p_hours)
    as h(weekday smallint, is_off boolean, opens_at time, closes_at time);
end
$$;

create function public.set_staff_services(
  p_salon_id uuid, p_staff_id uuid, p_service_ids uuid[]
)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  perform 1 from public.staff
    where id = p_staff_id and salon_id = p_salon_id for update;
  -- Removed services keep their staff, in case they are opened again.
  delete from public.staff_services ss
    using public.services s
    where s.id = ss.service_id and s.is_active
      and ss.salon_id = p_salon_id and ss.staff_id = p_staff_id;
  insert into public.staff_services (salon_id, staff_id, service_id)
  select p_salon_id, p_staff_id, s.id
  from public.services s
  where s.salon_id = p_salon_id and s.is_active and s.id = any(p_service_ids);
end
$$;

revoke execute on function
  public.set_salon_hours(uuid, jsonb),
  public.set_staff_hours(uuid, uuid, jsonb),
  public.set_staff_services(uuid, uuid, uuid[])
  from public, anon, authenticated;
grant execute on function
  public.set_salon_hours(uuid, jsonb),
  public.set_staff_hours(uuid, uuid, jsonb),
  public.set_staff_services(uuid, uuid, uuid[])
  to service_role;
