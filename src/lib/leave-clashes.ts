import type { SupabaseClient } from "@supabase/supabase-js";
import {
  entryColumns,
  toEntry,
  type AppointmentRow,
  type DaySchedule,
} from "./day-schedule";
import { type OwnerClients, type OwnerError, refuse } from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";
import { isUuid } from "./settings-result";

/**
 * Upcoming appointments nobody will be there for: their person is on leave
 * or has left, or the salon is closed that day. They stay booked until the
 * owner cancels or moves them.
 */
export async function loadLeaveClashes(
  session: SupabaseClient,
  salonId: string,
  now = new Date(),
): Promise<DaySchedule> {
  const [timeOff, staff] = await Promise.all([
    session
      .from("time_off")
      .select("staff_id, starts_at, ends_at")
      .eq("salon_id", salonId)
      .gt("ends_at", now.toISOString()),
    session
      .from("staff")
      .select("id, name, is_active")
      .eq("salon_id", salonId)
      .order("name"),
  ]);
  if (timeOff.error || staff.error) throw new Error("Could not load leave");

  const instant = (value: string) => `"${new Date(value).toISOString()}"`;
  const clashes = [
    ...timeOff.data.map(({ staff_id, starts_at, ends_at }) => {
      const parts = [
        `starts_at.lt.${instant(ends_at)}`,
        `ends_at.gt.${instant(starts_at)}`,
      ];
      if (staff_id) parts.push(`staff_id.eq.${staff_id}`);
      return `and(${parts.join(",")})`;
    }),
    ...staff.data.filter((s) => !s.is_active).map((s) => `staff_id.eq.${s.id}`),
  ];
  if (clashes.length === 0) return { staff: [], entries: [] };

  const { data, error } = await session
    .from("appointments")
    .select(entryColumns)
    .eq("salon_id", salonId)
    .eq("kind", "appointment")
    .eq("status", "booked")
    .gt("starts_at", now.toISOString())
    .or(clashes.join(","))
    .order("starts_at")
    .overrideTypes<AppointmentRow[], { merge: false }>();
  if (error) throw new Error("Could not load clashes");
  return {
    staff: staff.data.map(({ id, name }) => ({ id, name })),
    entries: data.map(toEntry),
  };
}

/** Cancels several upcoming appointments at once and says which. */
export async function cancelAppointments(
  { session, db }: OwnerClients,
  ids: string[],
  now = new Date(),
): Promise<{ ok: true; ids: string[] } | { ok: false; error: OwnerError }> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!Array.isArray(ids) || !ids.length || !ids.every(isUuid)) {
    return refuse("invalid_request");
  }
  const { data, error } = await db
    .from("appointments")
    .update({ status: "cancelled" })
    .in("id", ids)
    .eq("salon_id", salonId)
    .eq("kind", "appointment")
    .eq("status", "booked")
    .gt("starts_at", now.toISOString())
    .select("id");
  if (error) throw new Error(`Could not cancel (${error.code})`);
  return data.length
    ? { ok: true, ids: data.map((row) => row.id) }
    : refuse("changed");
}
