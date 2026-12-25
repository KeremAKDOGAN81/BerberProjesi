-- The least time between a customer booking and the appointment itself, zero
-- for no limit. The server checks it when it looks for free times, so owners
-- can still add someone who walks in. Written by the server for the owner.
alter table public.salons
  add column min_notice_minutes integer not null default 0
    check (min_notice_minutes between 0 and 2880);
