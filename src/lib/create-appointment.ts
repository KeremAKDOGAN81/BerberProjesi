import type { SupabaseClient } from "@supabase/supabase-js";
import { findFreeSlots } from "./find-free-slots";
import { istanbulDate } from "./istanbul-time";
import { normalizePhone } from "./phone";
import {
  isSubscribed,
  subscriptionColumns,
  type SubscriptionRow,
} from "./subscription";

export type BookingRequest = {
  salonSlug: string;
  serviceId: string;
  /** Null means "fark etmez". */
  staffId: string | null;
  startsAt: string;
  customerName: string;
  phone: string;
};

export type BookingError =
  | "invalid_request"
  | "invalid_name"
  | "invalid_phone"
  | "salon_closed"
  | "slot_taken"
  | "limit_reached";

/** Never carries customer details or anything about other appointments. */
export type BookingResult =
  | { ok: true; startsAt: string; staffId: string }
  | { ok: false; error: BookingError };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9-]{3,50}$/;
const EXCLUSION_VIOLATION = "23P01";
const DEADLOCK = "40P01";

/**
 * Someone who picked a time while it was still open to them may take this
 * long to write their name and the code.
 */
const GRACE_MINUTES = 10;

const refuse = (error: BookingError) => ({ ok: false as const, error });

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Checks what a customer asks for and finds who could do it. The request
 * comes from the browser, so nothing in it is trusted.
 */
export async function findOffer(
  db: SupabaseClient,
  request: BookingRequest,
  now = new Date(),
) {
  const { salonSlug, serviceId, staffId, startsAt, customerName, phone } =
    request;

  const start = new Date(typeof startsAt === "string" ? startsAt : NaN);
  if (
    typeof salonSlug !== "string" ||
    !SLUG.test(salonSlug) ||
    typeof serviceId !== "string" ||
    !UUID.test(serviceId) ||
    (staffId !== null &&
      (typeof staffId !== "string" || !UUID.test(staffId))) ||
    Number.isNaN(start.getTime())
  ) {
    return refuse("invalid_request");
  }

  const name =
    typeof customerName === "string"
      ? customerName.trim().replace(/\s+/g, " ")
      : "";
  if (name.length < 2 || name.length > 100) return refuse("invalid_name");

  const normalizedPhone =
    typeof phone === "string" ? normalizePhone(phone) : null;
  if (!normalizedPhone) return refuse("invalid_phone");

  const salon = await db
    .from("salons")
    .select(`id, ${subscriptionColumns}`)
    .eq("slug", salonSlug)
    .maybeSingle<{ id: string } & SubscriptionRow>();
  if (salon.error) {
    throw new Error("Could not load salon", { cause: salon.error });
  }
  if (!salon.data || !isSubscribed(salon.data, now)) {
    return refuse("salon_closed");
  }
  const salonId = salon.data.id;

  const slots = await findFreeSlots(db, {
    salonId,
    serviceId,
    staffId,
    date: istanbulDate(start),
    now,
    grace: GRACE_MINUTES,
  });
  const slot = slots.find((s) => s.startsAt === start.toISOString());
  if (!slot) return refuse("slot_taken");
  return {
    ok: true as const,
    salonId,
    staffIds: slot.staffIds,
    startsAt: slot.startsAt,
    name,
    phone: normalizedPhone,
  };
}

/**
 * Books an appointment. Needs a server-side client. The caller must have
 * verified that the phone number belongs to the customer.
 */
export async function createAppointment(
  db: SupabaseClient,
  request: BookingRequest,
  now = new Date(),
): Promise<BookingResult> {
  const offer = await findOffer(db, request, now);
  if (!offer.ok) return offer;
  const { salonId, startsAt } = offer;

  // With "fark etmez", spread the work at random. If someone else takes a
  // staff member in the meantime, try the next one who was free.
  for (const candidate of shuffle(offer.staffIds)) {
    const { error } = await db.rpc("book_appointment", {
      p_salon_id: salonId,
      p_staff_id: candidate,
      p_service_id: request.serviceId,
      p_starts_at: startsAt,
      p_customer_name: offer.name,
      p_phone: offer.phone,
    });
    if (!error) {
      return { ok: true, startsAt, staffId: candidate };
    }
    if (error.code === EXCLUSION_VIOLATION || error.code === DEADLOCK) continue;
    if (error.message === "salon_closed" || error.message === "limit_reached") {
      return refuse(error.message);
    }
    // No cause here: database details can contain the customer's name.
    throw new Error(`Could not book appointment (${error.code})`);
  }
  return refuse("slot_taken");
}
