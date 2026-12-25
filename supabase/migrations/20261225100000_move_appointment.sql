-- Gives a booked appointment another time, another person or both in one
-- step, so that the old time is never given up without the new one. A taken
-- time is refused by the constraint on the table. Duration and price stay
-- what the customer was told. Returns how it was before.
create function public.move_appointment(
  p_salon_id uuid,
  p_id uuid,
  p_staff_id uuid,
  p_starts_at timestamptz,
  -- False when the new day is so near that hearing about the move is enough.
  p_remind boolean
)
returns table (old_staff_id uuid, old_starts_at timestamptz)
language plpgsql volatile security invoker set search_path = ''
as $$
declare
  entry public.appointments;
begin
  select * into entry from public.appointments a
    where a.id = p_id
      and a.salon_id = p_salon_id
      and a.kind = 'appointment'
      and a.status = 'booked'
    for update;
  if not found then
    raise exception 'changed';
  end if;

  perform 1 from public.staff st
    where st.id = p_staff_id
      and st.salon_id = p_salon_id
      and st.is_active and st.is_bookable
      and (
        st.id = entry.staff_id
        or exists (
          select 1 from public.staff_services ss
          where ss.staff_id = st.id and ss.service_id = entry.service_id
        )
      );
  if not found then
    raise exception 'not_offered';
  end if;

  update public.appointments a
    set staff_id = p_staff_id,
        starts_at = p_starts_at,
        ends_at = p_starts_at + make_interval(mins => entry.duration_minutes),
        reminded_at = case
          when p_starts_at = entry.starts_at then entry.reminded_at
          when p_remind then null
          else now()
        end
    where a.id = p_id;
  return query select entry.staff_id, entry.starts_at;
end
$$;

-- Only our server may call it, after checking that the caller is the owner.
revoke execute on function public.move_appointment(uuid, uuid, uuid, timestamptz, boolean)
  from public, anon, authenticated;
grant execute on function public.move_appointment(uuid, uuid, uuid, timestamptz, boolean)
  to service_role;
