-- Added up in the database, because the API returns at most 1000 rows and a
-- busy salon can have more appointments than that in a month.
create function public.appointment_income(
  p_salon_id uuid, p_from timestamptz, p_to timestamptz, p_now timestamptz
)
returns table (
  service_id uuid, staff_id uuid, visits bigint, income numeric, upcoming bigint
)
language sql stable security invoker set search_path = ''
as $$
  select a.service_id, a.staff_id,
    count(*) filter (where a.ends_at <= p_now),
    coalesce(sum(a.price) filter (where a.ends_at <= p_now), 0),
    count(*) filter (where a.ends_at > p_now)
  from public.appointments a
  -- "booked" leaves out cancelled appointments and customers who never came.
  where a.salon_id = p_salon_id
    and a.kind = 'appointment' and a.status = 'booked'
    and a.starts_at >= p_from and a.starts_at < p_to
  group by a.service_id, a.staff_id
$$;

-- Only our server, after checking that the caller owns the salon.
revoke execute on function
  public.appointment_income(uuid, timestamptz, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function
  public.appointment_income(uuid, timestamptz, timestamptz, timestamptz)
  to service_role;
