import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays,
  isCalendarDate,
  istanbulDate,
  istanbulInstant,
  toMinutes,
} from "./istanbul-time";
import { loadPanelSession } from "./panel-session";
import { normalizePhone } from "./phone";

/**
 * Changes to the calendar, for the salon owner only. Each function checks the
 * signed-in person itself, then writes with server rights, always limited to
 * that owner's salon.
 */
export type OwnerClients = {
  /** The signed-in person's own client. */
  session: SupabaseClient;
  /** Server rights. */
  db: SupabaseClient;
};

export type OwnerError =
  | "not_allowed"
  | "invalid_request"
  | "invalid_name"
  | "invalid_phone"
  | "invalid_date"
  | "invalid_time"
  | "salon_closed"
  | "not_offered"
  | "conflict"
  | "changed";
export type OwnerResult = { ok: true } | { ok: false; error: OwnerError };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_DAYS_AHEAD = 365;

const refuse = (error: OwnerError): OwnerResult => ({ ok: false, error });
const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);
const isClock = (value: unknown): value is string =>
  typeof value === "string" && CLOCK.test(value);

/** Exclusion constraint, or a deadlock between two writers for one hour. */
const isConflict = (code: string) => code === "23P01" || code === "40P01";

async function ownedSalonId(session: SupabaseClient): Promise<string | null> {
  const member = (await loadPanelSession(session))?.member;
  return member?.role === "owner" ? member.salon.id : null;
}

/** Today or later, so an earlier walk-in today can still be entered. */
function isEnterableDate(date: unknown, now: Date): date is string {
  if (typeof date !== "string" || !isCalendarDate(date)) return false;
  const today = istanbulDate(now);
  return date >= today && date <= addDays(today, MAX_DAYS_AHEAD);
}

export type NewAppointment = {
  serviceId: string;
  staffId: string;
  date: string;
  time: string;
  customerName: string;
  /** May be empty. */
  phone: string;
};

export async function addAppointment(
  { session, db }: OwnerClients,
  input: NewAppointment,
  now = new Date(),
): Promise<OwnerResult> {
  const salonId = await ownedSalonId(session);
  if (!salonId) return refuse("not_allowed");

  if (!isUuid(input.serviceId) || !isUuid(input.staffId)) {
    return refuse("invalid_request");
  }
  if (!isEnterableDate(input.date, now)) return refuse("invalid_date");
  if (!isClock(input.time)) return refuse("invalid_time");
  const name = String(input.customerName ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 100) return refuse("invalid_name");
  const typedPhone = String(input.phone ?? "").trim();
  const phone = typedPhone ? normalizePhone(typedPhone) : null;
  if (typedPhone && !phone) return refuse("invalid_phone");

  const { error } = await db.rpc("add_appointment", {
    p_salon_id: salonId,
    p_staff_id: input.staffId,
    p_service_id: input.serviceId,
    p_starts_at: istanbulInstant(
      input.date,
      toMinutes(input.time),
    ).toISOString(),
    p_customer_name: name,
    p_phone: phone,
  });
  if (!error) return { ok: true };
  if (isConflict(error.code)) return refuse("conflict");
  if (error.message === "salon_closed" || error.message === "not_offered") {
    return refuse(error.message);
  }
  throw new Error(`Could not add appointment (${error.code})`);
}

export type NewBlock = {
  /** Null blocks the hours for the whole team. */
  staffId: string | null;
  date: string;
  from: string;
  to: string;
};

export async function blockHours(
  { session, db }: OwnerClients,
  input: NewBlock,
  now = new Date(),
): Promise<OwnerResult> {
  const salonId = await ownedSalonId(session);
  if (!salonId) return refuse("not_allowed");

  if (input.staffId !== null && !isUuid(input.staffId)) {
    return refuse("invalid_request");
  }
  if (!isEnterableDate(input.date, now)) return refuse("invalid_date");
  if (!isClock(input.from) || !isClock(input.to) || input.from >= input.to) {
    return refuse("invalid_time");
  }

  let query = db
    .from("staff")
    .select("id")
    .eq("salon_id", salonId)
    .eq("is_active", true)
    .eq("is_bookable", true);
  if (input.staffId) query = query.eq("id", input.staffId);
  const staff = await query;
  if (staff.error) throw new Error("Could not load staff");
  if (!staff.data.length) return refuse("not_offered");

  const instant = (time: string) =>
    istanbulInstant(input.date, toMinutes(time)).toISOString();
  // One statement: either everyone's hours close or nobody's.
  const { error } = await db.from("appointments").insert(
    staff.data.map(({ id }) => ({
      salon_id: salonId,
      staff_id: id,
      kind: "block",
      starts_at: instant(input.from),
      ends_at: instant(input.to),
    })),
  );
  if (!error) return { ok: true };
  if (isConflict(error.code)) return refuse("conflict");
  throw new Error(`Could not block hours (${error.code})`);
}

export type EntryChange = "cancel" | "no_show" | "undo_no_show";

export async function changeEntry(
  { session, db }: OwnerClients,
  id: string,
  change: EntryChange,
  now = new Date(),
): Promise<OwnerResult> {
  const salonId = await ownedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!isUuid(id)) return refuse("invalid_request");

  const move = (from: string, to: string) =>
    db
      .from("appointments")
      .update({ status: to })
      .eq("id", id)
      .eq("salon_id", salonId)
      .eq("status", from);
  let query;
  if (change === "cancel") query = move("booked", "cancelled");
  else if (change === "undo_no_show") query = move("no_show", "booked");
  else if (change === "no_show") {
    // Nobody can fail to turn up before the appointment has started.
    query = move("booked", "no_show")
      .eq("kind", "appointment")
      .lte("starts_at", now.toISOString());
  } else return refuse("invalid_request");

  const { data, error } = await query.select("id");
  if (error) throw new Error(`Could not change entry (${error.code})`);
  return data.length ? { ok: true } : refuse("changed");
}

export type BookingOptions = {
  services: { id: string; name: string; durationMinutes: number }[];
  staff: { id: string; name: string; serviceIds: string[] }[];
};

/** What the owner can choose from in the panel forms. */
export async function loadBookingOptions(
  session: SupabaseClient,
  salonId: string,
): Promise<BookingOptions> {
  const [services, staff] = await Promise.all([
    session
      .from("services")
      .select("id, name, duration_minutes")
      .eq("salon_id", salonId)
      .eq("is_active", true)
      .order("name"),
    session
      .from("staff")
      .select("id, name, staff_services(service_id)")
      .eq("salon_id", salonId)
      .eq("is_active", true)
      .eq("is_bookable", true)
      .order("name"),
  ]);
  if (services.error || staff.error) throw new Error("Could not load options");
  return {
    services: services.data.map((s) => ({
      id: s.id,
      name: s.name,
      durationMinutes: s.duration_minutes,
    })),
    staff: staff.data.map((s) => ({
      id: s.id,
      name: s.name,
      serviceIds: s.staff_services.map((row) => row.service_id),
    })),
  };
}
