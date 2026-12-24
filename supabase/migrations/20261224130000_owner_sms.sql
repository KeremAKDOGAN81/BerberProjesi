-- Whether the salon's owner gets an SMS about bookings and cancellations.
-- Employees always hear about their own appointments, so they have no switch.
alter table public.salons
  add column owner_sms boolean not null default true;
