-- Appointments and blocked hours share one table, so one constraint covers both.

create extension if not exists btree_gist with schema extensions;

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id),
  staff_id uuid not null,
  kind text not null default 'appointment'
    check (kind in ('appointment', 'block')),
  status text not null default 'booked'
    check (status in ('booked', 'cancelled', 'no_show')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- Empty for blocked hours. Duration and price are copies taken at booking.
  service_id uuid,
  duration_minutes integer,
  price numeric(10, 2),
  customer_name text check (length(trim(customer_name)) between 1 and 100),
  created_at timestamptz not null default now(),
  unique (salon_id, id),
  -- No cascade: staff and services with history cannot be deleted.
  foreign key (salon_id, staff_id) references public.staff (salon_id, id),
  foreign key (salon_id, service_id) references public.services (salon_id, id),
  constraint appointments_time_order check (ends_at > starts_at),
  constraint appointments_kind_fields check (
    (kind = 'appointment'
      and service_id is not null
      and duration_minutes is not null
      and price is not null
      and customer_name is not null
      and ends_at - starts_at = make_interval(mins => duration_minutes))
    or
    (kind = 'block'
      and status <> 'no_show'
      and service_id is null
      and duration_minutes is null
      and price is null
      and customer_name is null)
  ),
  -- The rule the product depends on: one staff member, one thing at a time.
  -- Ranges are half-open, so 10:00-10:30 and 10:30-11:00 do not collide.
  constraint appointments_no_overlap exclude using gist (
    staff_id extensions.gist_uuid_ops with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);
create index appointments_salon_starts_idx
  on public.appointments (salon_id, starts_at);
create index appointments_salon_staff_idx
  on public.appointments (salon_id, staff_id);
create index appointments_salon_service_idx
  on public.appointments (salon_id, service_id);

-- The phone number sits apart because RLS hides rows, not columns.
create table public.appointment_contacts (
  appointment_id uuid primary key,
  salon_id uuid not null,
  -- Turkish mobile number, always stored as +905XXXXXXXXX.
  phone text not null check (phone ~ '^\+905[0-9]{9}$'),
  foreign key (salon_id, appointment_id)
    references public.appointments (salon_id, id) on delete cascade
);
create index appointment_contacts_salon_appointment_idx
  on public.appointment_contacts (salon_id, appointment_id);
create index appointment_contacts_salon_phone_idx
  on public.appointment_contacts (salon_id, phone);

-- Duration and price always come from the service, whatever the caller sends.
create function private.copy_service_details()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  select s.duration_minutes, s.price
    into new.duration_minutes, new.price
    from public.services s
    where s.id = new.service_id and s.salon_id = new.salon_id;
  new.ends_at := new.starts_at + make_interval(mins => new.duration_minutes);
  return new;
end
$$;

create trigger appointments_copy_service_details
  before insert on public.appointments
  for each row when (new.kind = 'appointment')
  execute function private.copy_service_details();

create function private.my_staff_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select id from public.staff
  where user_id = (select auth.uid()) and is_active
$$;

revoke execute on function private.copy_service_details() from public, anon;
revoke execute on function private.my_staff_ids() from public, anon;
grant execute on function private.my_staff_ids() to authenticated;

-- Row Level Security ---------------------------------------------------------

alter table public.appointments enable row level security;
alter table public.appointment_contacts enable row level security;

create policy "members read" on public.appointments
  for select to authenticated
  using (salon_id in (select private.my_salon_ids()));

create policy "owners and the assigned staff member read"
  on public.appointment_contacts
  for select to authenticated
  using (
    salon_id in (select private.my_owned_salon_ids())
    or exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and a.staff_id in (select private.my_staff_ids())
    )
  );

-- Grants ---------------------------------------------------------------------

revoke all on public.appointments, public.appointment_contacts
  from anon, authenticated;
grant select, insert, update, delete
  on public.appointments, public.appointment_contacts to service_role;

-- "price" is left out: employees must not see appointment revenue.
grant select (
  id, salon_id, staff_id, kind, status, starts_at, ends_at,
  service_id, duration_minutes, customer_name, created_at
) on public.appointments to authenticated;
grant select on public.appointment_contacts to authenticated;
