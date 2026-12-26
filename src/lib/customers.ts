import type { SupabaseClient } from "@supabase/supabase-js";
import type { OwnerClients } from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";
import { isUuid } from "./settings-result";

export type CustomerAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: "booked" | "no_show" | "cancelled";
  /** One number may stand for several people, such as a parent and a child. */
  customerName: string;
  serviceName: string;
  staffName: string;
};

/** One number, or one name where the salon has no number. */
export type Customer = {
  /** The name on their newest appointment. */
  name: string;
  phone: string | null;
  visits: number;
  noShows: number;
  /** Next one first. */
  ahead: CustomerAppointment[];
  /** Latest first, at most five. Cancelled ones too. */
  before: CustomerAppointment[];
};

export type CustomerSearchResult =
  | { ok: true; customers: Customer[]; hasMore: boolean }
  | { ok: false; error: "not_allowed" | "too_short" };

const MAX_CUSTOMERS = 20;

/** What was typed, as words of a name or digits of a number. */
export function readSearch(
  text: string,
): { words: string[] } | { digits: string } | null {
  const typed = text.trim().slice(0, 100);
  if (/^[\d\s()+.-]+$/.test(typed)) {
    const digits = typed
      .replace(/[^\d+]/g, "")
      // The ways to begin a number, which is stored as +905XXXXXXXXX.
      .replace(/^(?:\+90|0090|90(?=5\d{9}$)|0(?=5))/, "")
      .replace(/\D/g, "");
    return digits.length >= 3 ? { digits } : null;
  }
  const words = typed.split(/\s+/);
  return words.join("").length >= 2 ? { words } : null;
}

type Row = {
  place: number;
  phone: string | null;
  visits: number;
  no_shows: number;
  appointment_id: string;
  starts_at: string;
  ends_at: string;
  status: CustomerAppointment["status"];
  customer_name: string;
  service_name: string;
  staff_name: string;
  is_ahead: boolean;
};

/** Looks through the signed-in owner's own customers. */
export async function searchCustomers(
  { session, db }: OwnerClients,
  text: string,
  now = new Date(),
): Promise<CustomerSearchResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return { ok: false, error: "not_allowed" };
  const search = readSearch(String(text ?? ""));
  if (!search) return { ok: false, error: "too_short" };

  const { data, error } = await db.rpc("search_customers", {
    p_salon_id: salonId,
    p_words: "words" in search ? search.words : null,
    p_digits: "digits" in search ? search.digits : null,
    p_now: now.toISOString(),
    // One more tells whether there are others.
    p_limit: MAX_CUSTOMERS + 1,
  });
  if (error) throw new Error(`Could not search customers (${error.code})`);

  const groups = Map.groupBy(data as Row[], (row) => row.place);
  const customers = [...groups.values()].map((rows): Customer => {
    const newest = rows.reduce((a, b) =>
      Date.parse(b.starts_at) > Date.parse(a.starts_at) ? b : a,
    );
    return {
      name: newest.customer_name,
      phone: newest.phone,
      visits: newest.visits,
      noShows: newest.no_shows,
      ahead: rows.filter((row) => row.is_ahead).map(toAppointment),
      before: rows.filter((row) => !row.is_ahead).map(toAppointment),
    };
  });
  return {
    ok: true,
    customers: customers.slice(0, MAX_CUSTOMERS),
    hasMore: customers.length > MAX_CUSTOMERS,
  };
}

const toAppointment = (row: Row): CustomerAppointment => ({
  id: row.appointment_id,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  status: row.status,
  customerName: row.customer_name,
  serviceName: row.service_name,
  staffName: row.staff_name,
});

/**
 * Whose appointment that is. `session` must be the owner's own client. Null
 * when it is not one of theirs.
 */
export async function loadCustomerOf(
  session: SupabaseClient,
  salonId: string,
  appointmentId: unknown,
): Promise<{ name: string; phone: string | null } | null> {
  if (!isUuid(appointmentId)) return null;
  const { data, error } = await session
    .from("appointments")
    .select("customer_name, appointment_contacts(phone)")
    .eq("id", appointmentId)
    .eq("salon_id", salonId)
    .eq("kind", "appointment")
    .maybeSingle<{
      customer_name: string;
      appointment_contacts: { phone: string }[];
    }>();
  if (error) throw new Error("Could not load customer");
  return (
    data && {
      name: data.customer_name,
      phone: data.appointment_contacts[0]?.phone ?? null,
    }
  );
}

export type RemoveCustomerResult =
  | { ok: true }
  | { ok: false; error: "not_allowed" | "has_upcoming" | "changed" };

/**
 * Takes the name and number of a customer out of the owner's own salon for
 * good. The customer is named by one of their appointments.
 */
export async function removeCustomer(
  { session, db }: OwnerClients,
  appointmentId: string,
  now = new Date(),
): Promise<RemoveCustomerResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return { ok: false, error: "not_allowed" };
  if (!isUuid(appointmentId)) return { ok: false, error: "changed" };
  const { data: cleared, error } = await db.rpc("remove_customer", {
    p_salon_id: salonId,
    p_appointment_id: appointmentId,
    p_now: now.toISOString(),
  });
  if (error?.message === "has_upcoming") {
    return { ok: false, error: "has_upcoming" };
  }
  if (error) throw new Error(`Could not remove customer (${error.code})`);
  return cleared ? { ok: true } : { ok: false, error: "changed" };
}
