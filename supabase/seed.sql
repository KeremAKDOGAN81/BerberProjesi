-- Made-up development data. No real salons or people.

insert into public.salons (id, slug, name) values
  ('a0000000-0000-4000-8000-000000000001', 'deneme-berber', 'Akdoğan Berber'),
  ('b0000000-0000-4000-8000-000000000001', 'ornek-kuafor', 'Örnek Kuaför')
on conflict do nothing;

insert into public.staff (id, salon_id, name, role) values
  ('a0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'Usta Bir', 'owner'),
  ('a0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'Usta İki', 'employee'),
  ('b0000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000001', 'Kuaför Bir', 'owner'),
  ('b0000000-0000-4000-8000-000000000012', 'b0000000-0000-4000-8000-000000000001', 'Kuaför İki', 'employee')
on conflict do nothing;

insert into public.services (id, salon_id, name, duration_minutes, price) values
  ('a0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000001', 'Saç', 30, 300),
  ('a0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000001', 'Sakal', 30, 200),
  ('a0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000001', 'Saç + sakal', 60, 450),
  ('b0000000-0000-4000-8000-000000000021', 'b0000000-0000-4000-8000-000000000001', 'Kesim', 45, 500),
  ('b0000000-0000-4000-8000-000000000022', 'b0000000-0000-4000-8000-000000000001', 'Boya', 120, 1500)
on conflict do nothing;

-- Everyone does everything, except that only Kuaför Bir does "Boya".
insert into public.staff_services (salon_id, staff_id, service_id)
select st.salon_id, st.id, sv.id
from public.staff st
join public.services sv on sv.salon_id = st.salon_id
where st.salon_id in ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001')
  and not (st.id = 'b0000000-0000-4000-8000-000000000012' and sv.id = 'b0000000-0000-4000-8000-000000000022')
on conflict do nothing;

-- Monday to Saturday, closed on Sunday.
insert into public.salon_hours (salon_id, weekday, opens_at, closes_at)
select s.id, d, '09:00', '19:00'
from public.salons s cross join generate_series(1, 6) d
where s.slug in ('deneme-berber', 'ornek-kuafor')
on conflict do nothing;

-- Usta İki starts late on Saturdays and is off on Mondays.
insert into public.staff_hours (salon_id, staff_id, weekday, is_off, opens_at, closes_at) values
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000012', 1, true, null, null),
  ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000012', 6, false, '12:00', '19:00')
on conflict do nothing;

-- Lunch break for the whole of Akdoğan Berber.
insert into public.breaks (id, salon_id, weekday, starts_at, ends_at)
select ('a0000000-0000-4000-8000-00000000003' || d)::uuid,
  'a0000000-0000-4000-8000-000000000001', d, '13:00', '14:00'
from generate_series(1, 6) d
on conflict do nothing;
