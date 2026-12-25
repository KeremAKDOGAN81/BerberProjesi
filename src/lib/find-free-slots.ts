import type { SupabaseClient } from "@supabase/supabase-js";
import { freeStartTimes, isBookableDate } from "./availability";
import { loadStaffDays, rows } from "./staff-days";
import {
  isSubscribed,
  subscriptionColumns,
  type SubscriptionRow,
} from "./subscription";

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
  /** Minutes by which the salon's notice may be missed. */
  grace?: number;
};

/**
 * Free start times for one service on one day, as customers may book them.
 * Needs a server-side client.
 * Returns only times and staff ids, never anything about customers.
 */
export async function findFreeSlots(
  db: SupabaseClient,
  { salonId, serviceId, staffId, date, now = new Date(), grace = 0 }: Query,
): Promise<FreeSlot[]> {
  if (!isBookableDate(date, now)) return [];

  const inSalon = (table: string, columns: string) =>
    db.from(table).select(columns).eq("salon_id", salonId);

  const [salons, services, staff, able, dayOf] = await Promise.all([
    db
      .from("salons")
      .select(`min_notice_minutes, ${subscriptionColumns}`)
      .eq("id", salonId)
      .then(rows<{ min_notice_minutes: number } & SubscriptionRow>),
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

  const [salon] = salons;
  const [service] = services;
  if (!salon || !isSubscribed(salon, now) || !service) return [];
  const notice = Math.max(salon.min_notice_minutes - grace, 0);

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
      notice,
    )) {
      const key = start.toISOString();
      slots.set(key, [...(slots.get(key) ?? []), id]);
    }
  }

  return [...slots]
    .map(([startsAt, staffIds]) => ({ startsAt, staffIds }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
