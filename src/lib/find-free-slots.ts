import type { SupabaseClient } from "@supabase/supabase-js";
import { freeStartTimes, isBookableDate } from "./availability";
import { loadStaffDays, rows } from "./staff-days";

export type FreeSlot = {
  startsAt: string;
  /** Who is free then. More than one only when no staff member was chosen. */
  staffIds: string[];
};

type Query = {
  salonId: string;
  serviceId: string;
  /** Null means "fark etmez". */
  staffId: string | null;
  date: string;
  now?: Date;
};

/**
 * Free start times for one service on one day. Needs a server-side client.
 * Returns only times and staff ids, never anything about customers.
 */
export async function findFreeSlots(
  db: SupabaseClient,
  { salonId, serviceId, staffId, date, now = new Date() }: Query,
): Promise<FreeSlot[]> {
  if (!isBookableDate(date, now)) return [];

  const inSalon = (table: string, columns: string) =>
    db.from(table).select(columns).eq("salon_id", salonId);

  const [salons, services, staff, able, dayOf] = await Promise.all([
    db
      .from("salons")
      .select("id")
      .eq("id", salonId)
      .eq("subscription_active", true)
      .then(rows<{ id: string }>),
    inSalon("services", "duration_minutes")
      .eq("id", serviceId)
      .eq("is_active", true)
      .then(rows<{ duration_minutes: number }>),
    inSalon("staff", "id")
      .eq("is_active", true)
      .eq("is_bookable", true)
      .then(rows<{ id: string }>),
    inSalon("staff_services", "staff_id")
      .eq("service_id", serviceId)
      .then(rows<{ staff_id: string }>),
    loadStaffDays(db, salonId, date),
  ]);

  const service = services[0];
  if (!salons.length || !service) return [];

  const ableIds = new Set(able.map((row) => row.staff_id));
  const candidates = staff.filter(
    ({ id }) => ableIds.has(id) && (staffId === null || staffId === id),
  );

  const slots = new Map<string, string[]>();
  for (const { id } of candidates) {
    for (const start of freeStartTimes(
      date,
      service.duration_minutes,
      dayOf(id),
      now,
    )) {
      const key = start.toISOString();
      slots.set(key, [...(slots.get(key) ?? []), id]);
    }
  }

  return [...slots]
    .map(([startsAt, staffIds]) => ({ startsAt, staffIds }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
