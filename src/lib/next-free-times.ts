import type { SupabaseClient } from "@supabase/supabase-js";
import { findFreeSlots } from "./find-free-slots";
import { addDays, istanbulDate, isoWeekday } from "./istanbul-time";
import type { SalonPageData } from "./salon-page";

/** Staff id to the soonest time that person is free. */
export type NextFreeTimes = Record<string, string>;

/** Looks a week ahead. People with nothing free by then are left out. */
export async function findNextFreeTimes(
  db: SupabaseClient,
  slug: string,
  salon: SalonPageData,
  now = new Date(),
): Promise<NextFreeTimes> {
  // Asking for someone's shortest service finds every gap a longer one fits.
  const byDuration = salon.services.toSorted(
    (a, b) => a.durationMinutes - b.durationMinutes,
  );
  const waiting = new Map<string, string>();
  for (const person of salon.staff) {
    const service = byDuration.find((s) => person.serviceIds.includes(s.id));
    if (service) waiting.set(person.id, service.id);
  }
  if (!waiting.size) return {};

  const { data, error } = await db
    .from("salons")
    .select("id")
    .eq("slug", slug)
    .single();
  if (error) throw new Error("Could not load salon", { cause: error });

  const found: NextFreeTimes = {};
  const today = istanbulDate(now);
  for (let i = 0; i < 7 && waiting.size; i++) {
    const date = addDays(today, i);
    if (!salon.openWeekdays.includes(isoWeekday(date))) continue;
    await Promise.all(
      [...new Set(waiting.values())].map(async (serviceId) => {
        const slots = await findFreeSlots(db, {
          salonId: data.id,
          serviceId,
          staffId: null,
          date,
          now,
        });
        for (const { startsAt, staffIds } of slots) {
          for (const id of staffIds) {
            if (waiting.get(id) !== serviceId) continue;
            found[id] = startsAt;
            waiting.delete(id);
          }
        }
      }),
    );
  }
  return found;
}
