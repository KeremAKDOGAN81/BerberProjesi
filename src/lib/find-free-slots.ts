import type { SupabaseClient } from "@supabase/supabase-js";
import { freeStartTimes, isBookableDate, type StaffDay } from "./availability";
import { istanbulInstant, isoWeekday } from "./istanbul-time";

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

function rows<T>(result: { data: T[] | null; error: unknown }): T[] {
  if (result.error) {
    throw new Error("Could not load availability", { cause: result.error });
  }
  return result.data ?? [];
}

/**
 * Free start times for one service on one day. Needs a server-side client.
 * Returns only times and staff ids, never anything about customers.
 */
export async function findFreeSlots(
  db: SupabaseClient,
  { salonId, serviceId, staffId, date, now = new Date() }: Query,
): Promise<FreeSlot[]> {
  if (!isBookableDate(date, now)) return [];

  const weekday = isoWeekday(date);
  const dayStart = istanbulInstant(date, 0).toISOString();
  const dayEnd = istanbulInstant(date, 24 * 60).toISOString();
  const inSalon = (table: string, columns: string) =>
    db.from(table).select(columns).eq("salon_id", salonId);

  const [salons, services, staff, able, salonHours, staffHours, breaks, timeOff, taken] =
    (await Promise.all([
      db
        .from("salons")
        .select("id")
        .eq("id", salonId)
        .eq("subscription_active", true),
      inSalon("services", "duration_minutes")
        .eq("id", serviceId)
        .eq("is_active", true),
      inSalon("staff", "id").eq("is_active", true).eq("is_bookable", true),
      inSalon("staff_services", "staff_id").eq("service_id", serviceId),
      inSalon("salon_hours", "opens_at, closes_at").eq("weekday", weekday),
      inSalon("staff_hours", "staff_id, is_off, opens_at, closes_at").eq(
        "weekday",
        weekday,
      ),
      inSalon("breaks", "staff_id, starts_at, ends_at").eq("weekday", weekday),
      inSalon("time_off", "staff_id, starts_at, ends_at")
        .lt("starts_at", dayEnd)
        .gt("ends_at", dayStart),
      inSalon("appointments", "staff_id, starts_at, ends_at")
        .neq("status", "cancelled")
        .lt("starts_at", dayEnd)
        .gt("ends_at", dayStart),
    ]).then((results) => results.map((r) => rows(r as never)))) as [
      { id: string }[],
      { duration_minutes: number }[],
      { id: string }[],
      { staff_id: string }[],
      { opens_at: string; closes_at: string }[],
      {
        staff_id: string;
        is_off: boolean;
        opens_at: string;
        closes_at: string;
      }[],
      { staff_id: string | null; starts_at: string; ends_at: string }[],
      { staff_id: string | null; starts_at: string; ends_at: string }[],
      { staff_id: string; starts_at: string; ends_at: string }[],
    ];

  const service = services[0];
  if (!salons.length || !service) return [];

  const ableIds = new Set(able.map((row) => row.staff_id));
  const candidates = staff.filter(
    ({ id }) => ableIds.has(id) && (staffId === null || staffId === id),
  );

  const slots = new Map<string, string[]>();
  for (const { id } of candidates) {
    // A row without a staff id applies to the whole salon.
    const applies = (row: { staff_id: string | null }) =>
      row.staff_id === null || row.staff_id === id;
    const own = staffHours.find((row) => row.staff_id === id);
    const hours = own ? (own.is_off ? null : own) : salonHours[0];

    const day: StaffDay = {
      hours: hours ? { from: hours.opens_at, to: hours.closes_at } : null,
      breaks: breaks
        .filter(applies)
        .map((row) => ({ from: row.starts_at, to: row.ends_at })),
      busy: [...timeOff, ...taken].filter(applies).map((row) => ({
        from: new Date(row.starts_at),
        to: new Date(row.ends_at),
      })),
    };

    for (const start of freeStartTimes(
      date,
      service.duration_minutes,
      day,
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
