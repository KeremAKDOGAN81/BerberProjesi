-- What a salon knows about the customers of one stretch of its calendar: for
-- each appointment, how often the same number came or stayed away before it.
-- Counted here, because the API returns at most 1000 rows.
create function public.customer_history(
  p_salon_id uuid, p_from timestamptz, p_to timestamptz, p_now timestamptz
)
returns table (
  appointment_id uuid, visits bigint, no_shows bigint,
  last_visit_at timestamptz, last_service text
)
language sql stable security invoker set search_path = ''
as $$
  select a.id, h.visits, h.no_shows, h.last_visit_at, h.last_service
  from public.appointments a
  join public.appointment_contacts c on c.appointment_id = a.id
  cross join lateral (
    select
      count(*) filter (where e.status = 'booked') as visits,
      count(*) filter (where e.status = 'no_show') as no_shows,
      max(e.starts_at) filter (where e.status = 'booked') as last_visit_at,
      (array_agg(s.name order by e.starts_at desc)
        filter (where e.status = 'booked'))[1] as last_service
    from public.appointment_contacts ec
    join public.appointments e on e.id = ec.appointment_id
    join public.services s on s.id = e.service_id
    -- Never another salon's customers, even with the same number.
    where ec.salon_id = p_salon_id and ec.phone = c.phone
      and e.status <> 'cancelled'
      and e.starts_at < a.starts_at and e.ends_at <= p_now
  ) h
  where a.salon_id = p_salon_id and a.kind = 'appointment'
    and a.status <> 'cancelled'
    and a.starts_at < p_to and a.ends_at > p_from
$$;

-- Only our server, after checking that the caller owns the salon.
revoke execute on function
  public.customer_history(uuid, timestamptz, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function
  public.customer_history(uuid, timestamptz, timestamptz, timestamptz)
  to service_role;
