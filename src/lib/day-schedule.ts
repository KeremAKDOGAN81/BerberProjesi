import type { SupabaseClient } from "@supabase/supabase-js";
import { freeStartTimes } from "./availability";
import { istanbulInstant, isoWeekday, toMinutes } from "./istanbul-time";
import { loadBookingOptions } from "./owner-schedule";
import { loadStaffDays } from "./staff-days";

export type ScheduleEntry = {
  id: string;
  kind: "appointment" | "block";
  status: "booked" | "no_show";
  startsAt: string;
  endsAt: string;
  staffId: string;
  /** The rest is null for blocked hours. */
  customerName: string | null;
  serviceName: string | null;
  /** Also null when the viewer may not see this customer's number. */
  phone: string | null;
};

/** Why someone is not there on a day: leave, a closed salon, or no longer. */
export type Away = "leave" | "holiday" | "left";

export type DaySchedule = {
  staff: { id: string; name: string; away?: Away }[];
  entries: ScheduleEntry[];
};

export type AppointmentRow = {
  id: string;
  kind: ScheduleEntry["kind"];
  status: ScheduleEntry["status"];
  starts_at: string;
  ends_at: string;
  staff_id: string;
  customer_name: string | null;
  services: { name: string } | null;
  appointment_contacts: { phone: string }[];
};

export const entryColumns = `id, kind, status, starts_at, ends_at, staff_id,
  customer_name, services(name), appointment_contacts(phone)`;

export const toEntry = (row: AppointmentRow): ScheduleEntry => ({
  id: row.id,
  kind: row.kind,
  status: row.status,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  staffId: row.staff_id,
  customerName: row.customer_name,
  serviceName: row.services?.name ?? null,
  phone: row.appointment_contacts[0]?.phone ?? null,
});

/**
 * One salon day. `session` must be the signed-in person's own client: the
 * database then leaves out phone numbers they may not see, so those never
 * reach this server, let alone the browser.
 */
export async function loadDaySchedule(
  session: SupabaseClient,
  salonId: string,
  date: string,
): Promise<DaySchedule> {
  const dayStart = istanbulInstant(date, 0).toISOString();
  const dayEnd = istanbulInstant(date, 24 * 60).toISOString();
  const [appointments, staff, timeOff] = await Promise.all([
    session
      .from("appointments")
      .select(entryColumns)
      .eq("salon_id", salonId)
      .neq("status", "cancelled")
      .lt("starts_at", dayEnd)
      .gt("ends_at", dayStart)
      .order("starts_at")
      .overrideTypes<AppointmentRow[], { merge: false }>(),
    session
      .from("staff")
      .select("id, name, is_active, is_bookable")
      .eq("salon_id", salonId),
    session
      .from("time_off")
      .select("staff_id")
      .eq("salon_id", salonId)
      // The whole day; anyone away for a part of it still works.
      .lte("starts_at", dayStart)
      .gte("ends_at", dayEnd),
  ]);
  if (appointments.error || staff.error || timeOff.error) {
    throw new Error("Could not load schedule");
  }

  const busyIds = new Set(appointments.data.map((row) => row.staff_id));
  const offIds = new Set(timeOff.data.map((row) => row.staff_id));
  const awayOf = (s: { id: string; is_active: boolean }): Away | undefined =>
    !s.is_active
      ? "left"
      : offIds.has(s.id)
        ? "leave"
        : offIds.has(null)
          ? "holiday"
          : undefined;
  return {
    // Someone who has left still shows on the days they worked.
    staff: staff.data
      .filter((s) => (s.is_active && s.is_bookable) || busyIds.has(s.id))
      .map((s) => ({
        id: s.id as string,
        name: s.name as string,
        away: awayOf(s as { id: string; is_active: boolean }),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "tr")),
    entries: appointments.data.map(toEntry),
  };
}

/** The salon's hours that day in minutes, or a usual day when it is closed. */
export async function loadOpenHours(
  session: SupabaseClient,
  salonId: string,
  date: string,
): Promise<{ from: number; to: number }> {
  const { data, error } = await session
    .from("salon_hours")
    .select("opens_at, closes_at")
    .eq("salon_id", salonId)
    .eq("weekday", isoWeekday(date))
    .maybeSingle();
  if (error) throw new Error("Could not load opening hours");
  return {
    from: toMinutes(data?.opens_at ?? "09:00"),
    to: toMinutes(data?.closes_at ?? "19:00"),
  };
}

/** The starts one person still has free, for everyone who can be booked. */
export type StaffFreeTimes = { staffId: string; times: string[] };

/**
 * When the salon can still take someone that day, for the owner's calendar.
 * The same times customers are offered, so none beyond the 30th day ahead.
 */
export async function loadFreeTimes(
  session: SupabaseClient,
  salonId: string,
  date: string,
  now: Date,
): Promise<StaffFreeTimes[]> {
  const [{ services, staff }, dayOf] = await Promise.all([
    loadBookingOptions(session, salonId),
    loadStaffDays(session, salonId, date),
  ]);
  return staff.flatMap(({ id, serviceIds }) => {
    const durations = services
      .filter((service) => serviceIds.includes(service.id))
      .map((service) => service.durationMinutes);
    if (!durations.length) return [];
    // The shortest service finds every gap a longer one fits.
    const starts = freeStartTimes(date, Math.min(...durations), dayOf(id), now);
    return { staffId: id, times: starts.map((start) => start.toISOString()) };
  });
}
