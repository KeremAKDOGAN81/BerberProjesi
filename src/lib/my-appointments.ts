import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizePhone } from "./phone";
import {
  checkPhoneCode,
  sendPhoneCode,
  type CheckCodeResult,
  type SendCodeResult,
} from "./phone-code";
import { createPhoneProof, isPhoneProof, type ProofStore } from "./phone-proof";
import { isUuid } from "./settings-result";
import { sendSms } from "./sms";

export type MyAppointment = {
  id: string;
  startsAt: string;
  durationMinutes: number;
  price: number;
  serviceName: string;
  staffName: string;
};

type Listed = { ok: true; appointments: MyAppointment[] };
type Refused<E> = { ok: false; error: E };
type InvalidRequest = Refused<"invalid_request">;

export type RequestListResult =
  | Listed
  /** Not a failure: the customer now has to type the code. */
  | Refused<"code_sent">
  | Extract<SendCodeResult, { ok: false }>
  | InvalidRequest;
export type ConfirmListResult =
  Listed | Extract<CheckCodeResult, { ok: false }> | InvalidRequest;
export type CancelResult =
  | Listed
  /** The number has to be verified again. */
  | Refused<"expired">
  | InvalidRequest
  /** Nothing left to cancel; comes with what is there now. */
  | (Refused<"changed"> & { appointments: MyAppointment[] });

type Context = {
  /** Needs server-side rights. */
  db: SupabaseClient;
  proofs: ProofStore;
  now?: Date;
};

/**
 * First step: sends a code to the customer's number. A number without an
 * upcoming appointment gets the same answer but no SMS, so nobody can find out
 * who has one. Shows the list right away if the number was verified a few
 * minutes ago.
 */
export async function requestMyAppointments(
  { db, proofs, now = new Date() }: Context,
  input: { slug: string; phone: string },
  requester: string,
  send = sendSms,
): Promise<RequestListResult> {
  const phone = normalizePhone(String(input.phone));
  if (!phone) return { ok: false, error: "invalid_phone" };
  const salonId = await findSalonId(db, input.slug);
  if (!salonId) return { ok: false, error: "invalid_request" };

  const appointments = await loadUpcoming(db, salonId, phone, now);
  if (isPhoneProof(proofs.get(), phone, "cancel", now)) {
    return { ok: true, appointments };
  }
  const sent = await sendPhoneCode(
    db,
    {
      phone,
      purpose: "cancel",
      requester,
      salonId,
      isSilent: appointments.length === 0,
    },
    send,
  );
  return sent.ok ? { ok: false, error: "code_sent" } : sent;
}

/** Second step: checks the code and shows this number's appointments. */
export async function confirmMyAppointments(
  { db, proofs, now = new Date() }: Context,
  input: { slug: string; phone: string; code: string },
): Promise<ConfirmListResult> {
  const salonId = await findSalonId(db, input.slug);
  if (!salonId) return { ok: false, error: "invalid_request" };
  const check = await checkPhoneCode(db, {
    phone: input.phone,
    purpose: "cancel",
    code: input.code,
  });
  if (!check.ok) return check;
  proofs.set(createPhoneProof(check.phone, "cancel", now));
  return {
    ok: true,
    appointments: await loadUpcoming(db, salonId, check.phone, now),
  };
}

/** Cancels one of the verified number's own appointments, until it starts. */
export async function cancelMyAppointment(
  { db, proofs, now = new Date() }: Context,
  input: { slug: string; phone: string; id: string },
): Promise<CancelResult> {
  const phone = normalizePhone(String(input.phone));
  if (!phone || !isUuid(input.id)) {
    return { ok: false, error: "invalid_request" };
  }
  if (!isPhoneProof(proofs.get(), phone, "cancel", now)) {
    return { ok: false, error: "expired" };
  }
  const salonId = await findSalonId(db, input.slug);
  if (!salonId) return { ok: false, error: "invalid_request" };

  const upcoming = await loadUpcoming(db, salonId, phone, now);
  // Someone else's appointment looks the same as one that does not exist.
  if (!upcoming.some(({ id }) => id === input.id)) {
    return { ok: false, error: "changed", appointments: upcoming };
  }
  // The salon may have changed it in between, so the state is checked again.
  const { data, error } = await db
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", input.id)
    .eq("salon_id", salonId)
    .eq("kind", "appointment")
    .eq("status", "booked")
    .gt("starts_at", now.toISOString())
    .select("id");
  if (error) throw new Error(`Could not cancel appointment (${error.code})`);

  const appointments = upcoming.filter(({ id }) => id !== input.id);
  return data.length
    ? { ok: true, appointments }
    : { ok: false, error: "changed", appointments };
}

/** Also finds salons whose subscription is off: old appointments still stand. */
async function findSalonId(
  db: SupabaseClient,
  slug: string,
): Promise<string | undefined> {
  const { data, error } = await db
    .from("salons")
    .select("id")
    .eq("slug", String(slug))
    .maybeSingle();
  if (error) throw new Error(`Could not load salon (${error.code})`);
  return data?.id;
}

/** `phone` must be normalized. */
async function loadUpcoming(
  db: SupabaseClient,
  salonId: string,
  phone: string,
  now: Date,
): Promise<MyAppointment[]> {
  const { data, error } = await db
    .from("appointments")
    .select(
      `id, starts_at, duration_minutes, price, services(name), staff(name),
       appointment_contacts!inner()`,
    )
    .eq("salon_id", salonId)
    .eq("kind", "appointment")
    .eq("status", "booked")
    .gt("starts_at", now.toISOString())
    .eq("appointment_contacts.phone", phone)
    .order("starts_at")
    .overrideTypes<
      {
        id: string;
        starts_at: string;
        duration_minutes: number;
        price: number;
        services: { name: string };
        staff: { name: string };
      }[],
      { merge: false }
    >();
  if (error) throw new Error(`Could not load appointments (${error.code})`);
  return data.map((row) => ({
    id: row.id,
    startsAt: new Date(row.starts_at).toISOString(),
    durationMinutes: row.duration_minutes,
    price: row.price,
    serviceName: row.services.name,
    staffName: row.staff.name,
  }));
}
