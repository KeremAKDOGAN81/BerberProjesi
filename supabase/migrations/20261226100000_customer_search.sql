-- Set once a customer's name and number have been taken out on request.
-- Closed to signed-in accounts, like every column they are not given.
alter table public.appointments add column customer_removed_at timestamptz;

-- Names are typed on all sorts of keyboards: "isik" has to find "Işık".
create function private.plain_name(p_name text)
returns text
language sql immutable set search_path = ''
as $$
  select lower(
    translate(p_name, 'İIıŞşĞğÜüÖöÇçÂâÎîÛû', 'iiissgguuooccaaiiuu')
  )
$$;
revoke execute on function private.plain_name(text)
  from public, anon, authenticated;
grant execute on function private.plain_name(text) to service_role;

-- A salon's customers by name or by part of their number, whoever comes next
-- first. One row for each appointment: all that are ahead and the last five.
-- A customer is a number, or a name where no number was written down.
create function public.search_customers(
  p_salon_id uuid,
  -- Either every one of these is in the name, or the digits in the number.
  p_words text[], p_digits text,
  p_now timestamptz, p_limit integer
)
returns table (
  place bigint, phone text, visits bigint, no_shows bigint,
  appointment_id uuid, starts_at timestamptz, ends_at timestamptz,
  status text, customer_name text, service_name text, staff_name text,
  is_ahead boolean
)
language sql stable security invoker set search_path = ''
as $$
  with everyone as (
    select a.id, a.staff_id, a.service_id, a.starts_at, a.ends_at, a.status,
      a.customer_name, c.phone,
      coalesce(c.phone, private.plain_name(a.customer_name)) as customer,
      a.status = 'booked' and a.ends_at > p_now as is_ahead,
      case when p_digits is not null
        then coalesce(position(p_digits in c.phone) > 0, false)
        else not exists (
          select from unnest(p_words) as word
          where position(private.plain_name(word)
            in private.plain_name(a.customer_name)) = 0
        )
      end as fits
    from public.appointments a
    left join public.appointment_contacts c on c.appointment_id = a.id
    where a.salon_id = p_salon_id and a.kind = 'appointment'
      and a.customer_removed_at is null
  ),
  found as (
    select e.customer,
      count(*) filter (where e.status = 'booked' and not e.is_ahead) as visits,
      count(*) filter (where e.status = 'no_show') as no_shows,
      row_number() over (
        order by min(e.starts_at) filter (where e.is_ahead) nulls last,
          max(e.starts_at) desc, e.customer
      ) as place
    from everyone e
    group by e.customer
    having bool_or(e.fits)
    order by place
    limit p_limit
  ),
  numbered as (
    select f.place, f.visits, f.no_shows, e.*,
      row_number() over (
        partition by e.customer, e.is_ahead order by e.starts_at desc
      ) as nth
    from found f join everyone e on e.customer = f.customer
  )
  select n.place, n.phone, n.visits, n.no_shows, n.id, n.starts_at, n.ends_at,
    n.status, n.customer_name, s.name, t.name, n.is_ahead
  from numbered n
  join public.services s on s.id = n.service_id
  join public.staff t on t.id = n.staff_id
  where n.is_ahead or n.nth <= 5
  order by n.place, n.is_ahead desc,
    case when n.is_ahead then n.starts_at end, n.starts_at desc
$$;

-- Only our server, after checking that the caller owns the salon.
revoke execute on function
  public.search_customers(uuid, text[], text, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function
  public.search_customers(uuid, text[], text, timestamptz, integer)
  to service_role;
