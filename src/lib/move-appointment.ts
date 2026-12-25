import type { SupabaseClient } from "@supabase/supabase-js";
import { freeStartTimes } from "./availability";
import {
  addDays,
  isCalendarDate,
  istanbulDate,
  istanbulInstant,
  toMinutes,
} from "./istanbul-time";
import {
  isClock,
  isConflict,
  isEnterableDate,
  loadBookingOptions,
  refuse,
  type OwnerClients,
  type OwnerError,
} from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";
import { isUuid } from "./settings-result";
import { loadStaffDays } from "./staff-days";

export type MovableAppointment = {
  id: string;
  customerName: string;
  serviceName: string;
  durationMinutes: number;
  startsAt: string;
  staffId: string;
  /** Whether there is a customer number to write to. */
  hasPhone: boolean;
  /** Who can take it. */
  staff: { id: string; name: string }[];
};

type Row = {
  id: string;
  customer_name: string;
  duration_minutes: number;
  starts_at: string;
  staff_id: string;
  service_id: string;
  services: { name: string };
  appointment_contacts: { phone: string }[];
};

/** Null when it no longer exists, was cancelled, or is another salon's. */
export async function loadMovable(
  session: SupabaseClient,
  salonId: string,
  id: string,
): Promise<MovableAppointment | null> {
  if (!isUuid(id)) return null;
  const [appointment, { staff }] = await Promise.all([
    session
      .from("appointments")
      .select(
        `id, customer_name, duration_minutes, starts_at, staff_id, service_id,
         services(name), appointment_contacts(phone)`,
      )
      .eq("id", id)
      .eq("salon_id", salonId)
      .eq("kind", "appointment")
      .eq("status", "booked")
      .maybeSingle<Row>(),
    loadBookingOptions(session, salonId),
  ]);
  if (appointment.error) throw new Error("Could not load appointment");
  const row = appointment.data;
  if (!row) return null;
  return {
    id: row.id,
    customerName: row.customer_name,
    serviceName: row.services.name,
    durationMinutes: row.duration_minutes,
    startsAt: row.starts_at,
    staffId: row.staff_id,
    hasPhone: row.appointment_contacts.length > 0,
    staff: staff
      .filter(
        (s) => s.id === row.staff_id || s.serviceIds.includes(row.service_id),
      )
      .map(({ id, name }) => ({ id, name })),
  };
}

/**
 * When this person could take the appointment that day. The hour it holds now
 * counts as free, so it can also move by half its length. For the owner only.
 */
export async function loadMoveTimes(
  { session }: Pick<OwnerClients, "session">,
  id: string,
  to: { staffId: string; date: string },
  now = new Date(),
): Promise<string[]> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId || typeof to.date !== "string" || !isCalendarDate(to.date)) {
    return [];
  }
  const [appointment, dayOf] = await Promise.all([
    loadMovable(session, salonId, id),
    loadStaffDays(session, salonId, to.date, { except: id }),
  ]);
  if (!appointment?.staff.some((s) => s.id === to.staffId)) return [];
  return freeStartTimes(
    to.date,
    appointment.durationMinutes,
    dayOf(to.staffId),
    now,
  ).map((start) => start.toISOString());
}

export type MoveResult =
  | { ok: true; from: { staffId: string; startsAt: string } }
  | { ok: false; error: OwnerError };

export async function moveAppointment(
  { session, db }: OwnerClients,
  id: string,
  to: { staffId: string; date: string; time: string },
  now = new Date(),
): Promise<MoveResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!isUuid(id) || !isUuid(to.staffId)) return refuse("invalid_request");
  if (!isEnterableDate(to.date, now)) return refuse("invalid_date");
  if (!isClock(to.time)) return refuse("invalid_time");

  const { data, error } = await db.rpc("move_appointment", {
    p_salon_id: salonId,
    p_id: id,
    p_staff_id: to.staffId,
    p_starts_at: istanbulInstant(to.date, toMinutes(to.time)).toISOString(),
    // The customer hears about the move today, which is soon enough for
    // tomorrow.
    p_remind: to.date > addDays(istanbulDate(now), 1),
  });
  if (error) {
    if (isConflict(error.code)) return refuse("conflict");
    if (error.message === "changed" || error.message === "not_offered") {
      return refuse(error.message);
    }
    throw new Error(`Could not move appointment (${error.code})`);
  }
  const [before] = data as { old_staff_id: string; old_starts_at: string }[];
  return {
    ok: true,
    from: { staffId: before.old_staff_id, startsAt: before.old_starts_at },
  };
}
