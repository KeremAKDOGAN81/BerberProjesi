import type { SupabaseClient } from "@supabase/supabase-js";
import { loadOwnedSalonId } from "./panel-session";
import { parsePrice } from "./price";

// Everything here runs with the signed-in person's own client, so the
// database's owner rules apply on top of the checks below.

export type ServiceSetting = {
  id: string;
  name: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
  /** False when no working staff member performs it: customers cannot see it. */
  hasStaff: boolean;
};

/** As typed into the form. */
export type ServiceInput = { name: string; duration: string; price: string };

export type ServiceError =
  | "not_allowed"
  | "invalid_name"
  | "duplicate_name"
  | "invalid_duration"
  | "invalid_price"
  | "changed";
export type ServiceResult = { ok: true } | { ok: false; error: ServiceError };

const refuse = (error: ServiceError): ServiceResult => ({ ok: false, error });
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const sameName = (a: string, b: string) =>
  a.toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr");

export async function loadServices(
  session: SupabaseClient,
  salonId: string,
): Promise<ServiceSetting[]> {
  const { data, error } = await session
    .from("services")
    .select(
      `id, name, duration_minutes, price, is_active,
       staff_services(staff(is_active, is_bookable))`,
    )
    .eq("salon_id", salonId)
    .overrideTypes<
      {
        id: string;
        name: string;
        duration_minutes: number;
        price: number;
        is_active: boolean;
        staff_services: {
          staff: { is_active: boolean; is_bookable: boolean };
        }[];
      }[],
      { merge: false }
    >();
  if (error) throw new Error("Could not load services");
  return data
    .map((row) => ({
      id: row.id,
      name: row.name,
      durationMinutes: row.duration_minutes,
      price: row.price,
      isActive: row.is_active,
      hasStaff: row.staff_services.some(
        ({ staff }) => staff.is_active && staff.is_bookable,
      ),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

/** Adds a service, or changes one when `id` is given. */
export async function saveService(
  session: SupabaseClient,
  id: string | null,
  input: ServiceInput,
): Promise<ServiceResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (id !== null && !UUID.test(String(id))) return refuse("changed");

  const name = String(input.name).trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 100) return refuse("invalid_name");
  const typed = String(input.duration).trim();
  const duration = /^\d{1,3}$/.test(typed) ? Number(typed) : 0;
  if (duration < 5 || duration > 720 || duration % 5 !== 0) {
    return refuse("invalid_duration");
  }
  const price = parsePrice(String(input.price));
  if (price === null) return refuse("invalid_price");

  const services = await loadServices(session, salonId);
  if (
    services.some((s) => s.id !== id && s.isActive && sameName(s.name, name))
  ) {
    return refuse("duplicate_name");
  }

  // Appointments keep their own copy of price and duration, so a change here
  // only affects bookings made from now on.
  const values = { name, duration_minutes: duration, price };
  if (id !== null) {
    const { data, error } = await session
      .from("services")
      .update(values)
      .eq("id", id)
      .eq("salon_id", salonId)
      .select("id");
    if (error) throw new Error(`Could not save service (${error.code})`);
    return data.length ? { ok: true } : refuse("changed");
  }

  const [created, staff] = await Promise.all([
    session
      .from("services")
      .insert({ salon_id: salonId, ...values })
      .select("id")
      .single(),
    session
      .from("staff")
      .select("id")
      .eq("salon_id", salonId)
      .eq("is_active", true)
      .eq("is_bookable", true),
  ]);
  if (created.error || staff.error) throw new Error("Could not add service");
  // Start with everyone performing it; otherwise customers would not see it.
  const { error } = await session.from("staff_services").insert(
    staff.data.map((member) => ({
      salon_id: salonId,
      staff_id: member.id,
      service_id: created.data.id,
    })),
  );
  if (error) throw new Error(`Could not assign service (${error.code})`);
  return { ok: true };
}

/** Removed services stay in the database because old appointments use them. */
export async function setServiceActive(
  session: SupabaseClient,
  id: string,
  isActive: boolean,
): Promise<ServiceResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  const services = await loadServices(session, salonId);
  const service = services.find((s) => s.id === id);
  if (!service) return refuse("changed");
  if (
    isActive &&
    services.some(
      (s) => s.id !== id && s.isActive && sameName(s.name, service.name),
    )
  ) {
    return refuse("duplicate_name");
  }
  const { data, error } = await session
    .from("services")
    .update({ is_active: isActive === true })
    .eq("id", id)
    .eq("salon_id", salonId)
    .select("id");
  if (error) throw new Error(`Could not change service (${error.code})`);
  return data.length ? { ok: true } : refuse("changed");
}
