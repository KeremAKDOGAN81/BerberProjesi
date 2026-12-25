import type { SupabaseClient } from "@supabase/supabase-js";
import type { StaffDay } from "./availability";
import { istanbulInstant, isoWeekday } from "./istanbul-time";

type Hours = { opens_at: string; closes_at: string };
type Range = { staff_id: string | null; starts_at: string; ends_at: string };

/** The rows of a query, or an error when they could not be loaded. */
export function rows<T>(result: { data: unknown; error: unknown }): T[] {
  if (result.error) {
    throw new Error("Could not load availability", { cause: result.error });
  }
  return (result.data ?? []) as T[];
}

/**
 * What one day looks like for each person: hours, breaks and everything that
 * is taken. Holds only times, never anything about customers.
 */
export async function loadStaffDays(
  db: SupabaseClient,
  salonId: string,
  date: string,
  /** An appointment whose hours count as free. */
  { except }: { except?: string } = {},
): Promise<(staffId: string) => StaffDay> {
  const weekday = isoWeekday(date);
  const dayStart = istanbulInstant(date, 0).toISOString();
  const dayEnd = istanbulInstant(date, 24 * 60).toISOString();
  const inSalon = (table: string, columns: string) =>
    db.from(table).select(columns).eq("salon_id", salonId);

  const [salonHours, staffHours, breaks, timeOff, taken] = await Promise.all([
    inSalon("salon_hours", "opens_at, closes_at")
      .eq("weekday", weekday)
      .then(rows<Hours>),
    inSalon("staff_hours", "staff_id, is_off, opens_at, closes_at")
      .eq("weekday", weekday)
      .then(rows<Hours & { staff_id: string; is_off: boolean }>),
    inSalon("breaks", "staff_id, starts_at, ends_at")
      .eq("weekday", weekday)
      .then(rows<Range>),
    inSalon("time_off", "staff_id, starts_at, ends_at")
      .lt("starts_at", dayEnd)
      .gt("ends_at", dayStart)
      .then(rows<Range>),
    inSalon("appointments", "id, staff_id, starts_at, ends_at")
      .neq("status", "cancelled")
      .lt("starts_at", dayEnd)
      .gt("ends_at", dayStart)
      .then(rows<Range & { id: string }>)
      .then((taken) => taken.filter((row) => row.id !== except)),
  ]);

  return (staffId) => {
    // A row without a staff id applies to the whole salon.
    const applies = (row: Range) =>
      row.staff_id === null || row.staff_id === staffId;
    const own = staffHours.find((row) => row.staff_id === staffId);
    const hours = own ? (own.is_off ? null : own) : salonHours[0];
    return {
      hours: hours ? { from: hours.opens_at, to: hours.closes_at } : null,
      breaks: breaks
        .filter(applies)
        .map((row) => ({ from: row.starts_at, to: row.ends_at })),
      busy: [...timeOff, ...taken].filter(applies).map((row) => ({
        from: new Date(row.starts_at),
        to: new Date(row.ends_at),
      })),
    };
  };
}
