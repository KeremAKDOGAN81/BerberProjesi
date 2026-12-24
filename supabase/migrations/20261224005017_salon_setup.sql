-- Salon setup: salons, staff, services, working hours, breaks and time off.
-- Appointments come in a later migration.

-- Helpers live in a schema the Data API does not expose.
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Tables ---------------------------------------------------------------------

create table public.salons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (length(trim(name)) between 1 and 100),
  subscription_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint salons_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 50),
  -- The salon page lives at /[slug], so the site's own paths are off limits.
  constraint salons_slug_not_reserved
    check (slug not in (
      'panel', 'yonetim', 'randevum', 'api', 'admin', 'giris', 'cikis',
      'kvkk', 'gizlilik', 'iletisim', 'hakkimizda', 'www'
    ))
);

-- Site administrators are added by hand in the database, never from the site.
create table public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  -- Empty until the person gets a login.
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 100),
  role text not null default 'employee' check (role in ('owner', 'employee')),
  -- False for an owner who does not take appointments.
  is_bookable boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  -- Target for composite foreign keys that keep rows inside one salon.
  unique (salon_id, id),
  unique (salon_id, user_id),
  constraint staff_owner_stays_active check (role <> 'owner' or is_active)
);
create index staff_user_id_idx on public.staff (user_id);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  duration_minutes integer not null check (duration_minutes between 5 and 720),
  price numeric(10, 2) not null check (price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (salon_id, id)
);

-- Which staff member performs which service.
create table public.staff_services (
  salon_id uuid not null,
  staff_id uuid not null,
  service_id uuid not null,
  primary key (staff_id, service_id),
  foreign key (salon_id, staff_id)
    references public.staff (salon_id, id) on delete cascade,
  foreign key (salon_id, service_id)
    references public.services (salon_id, id) on delete cascade
);
create index staff_services_salon_staff_idx
  on public.staff_services (salon_id, staff_id);
create index staff_services_salon_service_idx
  on public.staff_services (salon_id, service_id);

-- All "time" columns are Europe/Istanbul wall-clock times.
-- weekday: 1 = Monday ... 7 = Sunday (ISO).

-- Salon default. No row for a weekday means closed.
create table public.salon_hours (
  salon_id uuid not null references public.salons (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  opens_at time not null,
  closes_at time not null,
  primary key (salon_id, weekday),
  check (closes_at > opens_at)
);

-- Per-staff override. No row for a weekday means the salon default applies.
create table public.staff_hours (
  salon_id uuid not null,
  staff_id uuid not null,
  weekday smallint not null check (weekday between 1 and 7),
  is_off boolean not null default false,
  opens_at time,
  closes_at time,
  primary key (staff_id, weekday),
  foreign key (salon_id, staff_id)
    references public.staff (salon_id, id) on delete cascade,
  constraint staff_hours_off_or_times check (
    (is_off and opens_at is null and closes_at is null)
    or (not is_off and opens_at is not null and closes_at is not null
        and closes_at > opens_at)
  )
);
create index staff_hours_salon_staff_idx
  on public.staff_hours (salon_id, staff_id);

-- Weekly breaks. An empty staff_id means the whole salon.
create table public.breaks (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  staff_id uuid,
  weekday smallint not null check (weekday between 1 and 7),
  starts_at time not null,
  ends_at time not null,
  foreign key (salon_id, staff_id)
    references public.staff (salon_id, id) on delete cascade,
  check (ends_at > starts_at)
);
create index breaks_salon_staff_idx on public.breaks (salon_id, staff_id);

-- Leave and holidays. An empty staff_id means the whole salon.
create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  staff_id uuid,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  foreign key (salon_id, staff_id)
    references public.staff (salon_id, id) on delete cascade,
  check (ends_at > starts_at)
);
create index time_off_salon_staff_idx on public.time_off (salon_id, staff_id);

-- Who is asking --------------------------------------------------------------

-- SECURITY DEFINER so policies on staff can read staff without recursion.
-- Both only ever answer for the calling user.
create function private.my_salon_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select salon_id from public.staff
  where user_id = (select auth.uid()) and is_active
$$;

create function private.my_owned_salon_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select salon_id from public.staff
  where user_id = (select auth.uid()) and is_active and role = 'owner'
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- Row Level Security ---------------------------------------------------------

alter table public.salons enable row level security;
alter table public.site_admins enable row level security;
alter table public.staff enable row level security;
alter table public.services enable row level security;
alter table public.staff_services enable row level security;
alter table public.salon_hours enable row level security;
alter table public.staff_hours enable row level security;
alter table public.breaks enable row level security;
alter table public.time_off enable row level security;

create policy "members read their salon" on public.salons
  for select to authenticated
  using (id in (select private.my_salon_ids()));
create policy "owners update their salon" on public.salons
  for update to authenticated
  using (id in (select private.my_owned_salon_ids()))
  with check (id in (select private.my_owned_salon_ids()));

create policy "admins see their own row" on public.site_admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Same rule for every table with a salon_id: members read, owners write.
do $$
declare
  t text;
begin
  foreach t in array array[
    'staff', 'services', 'staff_services', 'salon_hours',
    'staff_hours', 'breaks', 'time_off'
  ] loop
    execute format(
      'create policy "members read" on public.%I for select to authenticated
         using (salon_id in (select private.my_salon_ids()))', t);
    execute format(
      'create policy "owners insert" on public.%I for insert to authenticated
         with check (salon_id in (select private.my_owned_salon_ids()))', t);
    execute format(
      'create policy "owners update" on public.%I for update to authenticated
         using (salon_id in (select private.my_owned_salon_ids()))
         with check (salon_id in (select private.my_owned_salon_ids()))', t);
    execute format(
      'create policy "owners delete" on public.%I for delete to authenticated
         using (salon_id in (select private.my_owned_salon_ids()))', t);
  end loop;
end
$$;

-- Grants ---------------------------------------------------------------------

-- Start from nothing. "anon" gets no access: the public page asks our server.
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public
  to service_role;
grant select on all tables in schema public to authenticated;

-- Column lists keep owners away from slug, subscription, role, login link
-- and salon_id. The server changes those.
grant update (name) on public.salons to authenticated;

-- Staff and services are deactivated, not deleted: old appointments need them.
grant insert (salon_id, name, is_bookable, is_active),
  update (name, is_bookable, is_active)
  on public.staff to authenticated;
grant insert (salon_id, name, duration_minutes, price, is_active),
  update (name, duration_minutes, price, is_active)
  on public.services to authenticated;

grant insert, delete on public.staff_services to authenticated;
grant insert, delete, update (opens_at, closes_at)
  on public.salon_hours to authenticated;
grant insert, delete, update (is_off, opens_at, closes_at)
  on public.staff_hours to authenticated;
grant insert, delete, update (weekday, starts_at, ends_at)
  on public.breaks to authenticated;
grant insert, delete, update (starts_at, ends_at)
  on public.time_off to authenticated;
