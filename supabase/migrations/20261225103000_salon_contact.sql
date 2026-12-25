-- How customers reach the salon. Public: it stands on the salon page. The
-- checks matter because owners write these columns themselves and the page
-- turns them into links.
alter table public.salons
  add column phone text check (phone ~ '^\+90[2-58][0-9]{9}$'),
  add column address text check (length(trim(address)) between 5 and 200),
  add column instagram text check (instagram ~ '^[a-z0-9._]{1,30}$');

grant update (phone, address, instagram) on public.salons to authenticated;
