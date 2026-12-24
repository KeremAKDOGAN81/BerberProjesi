-- Which login belongs to which phone number. Kept apart from staff because
-- everyone in a salon can read the staff table.
create table public.panel_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  phone text not null unique check (phone ~ '^\+905[0-9]{9}$'),
  created_at timestamptz not null default now()
);

-- No policies on purpose: only the server may touch this table.
alter table public.panel_accounts enable row level security;
revoke all on public.panel_accounts from anon, authenticated;
grant select, insert, update, delete on public.panel_accounts to service_role;
