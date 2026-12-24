import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createAppointment,
  findOffer,
  type BookingError,
  type BookingRequest,
  type BookingResult,
} from "./create-appointment";
import {
  checkPhoneCode,
  sendPhoneCode,
  type CheckCodeResult,
  type SendCodeResult,
} from "./phone-code";
import { createPhoneProof, isPhoneProof } from "./phone-proof";
import { sendSms } from "./sms";

type ErrorOf<R> =
  Extract<R, { ok: false }> extends { error: infer E } ? E : never;

export type VerifiedBookingResult =
  | Extract<BookingResult, { ok: true }>
  | {
      ok: false;
      error:
        | BookingError
        | ErrorOf<SendCodeResult>
        | ErrorOf<CheckCodeResult>
        /** Not a failure: the customer now has to type the code. */
        | "code_sent";
    };

/** Where the proof of a verified number lives; a cookie on the site. */
export type ProofStore = {
  get(): string | undefined;
  set(proof: string): void;
  clear(): void;
};

type Context = {
  /** Needs server-side rights. */
  db: SupabaseClient;
  proofs: ProofStore;
  now?: Date;
};

/**
 * First step: sends a code to the customer's number. Books right away only if
 * the same number was verified a few minutes ago.
 */
export async function requestBooking(
  { db, proofs, now = new Date() }: Context,
  request: BookingRequest,
  requester: string,
  send = sendSms,
): Promise<VerifiedBookingResult> {
  // An SMS costs money, so none goes out for a time that cannot be booked.
  const offer = await findOffer(db, request, now);
  if (!offer.ok) return offer;
  if (isPhoneProof(proofs.get(), offer.phone, now)) {
    return book({ db, proofs, now }, request);
  }
  // Whether this number has appointments is not said before it is verified.
  const sent = await sendPhoneCode(
    db,
    { phone: offer.phone, purpose: "booking", requester },
    send,
  );
  return sent.ok ? { ok: false, error: "code_sent" } : sent;
}

/** Second step: checks the code and books. */
export async function confirmBooking(
  { db, proofs, now = new Date() }: Context,
  request: BookingRequest,
  code: string,
): Promise<VerifiedBookingResult> {
  const check = await checkPhoneCode(db, {
    phone: request.phone,
    purpose: "booking",
    code,
  });
  if (!check.ok) return check;
  // The code is used up now; the proof stands in for it if booking fails.
  proofs.set(createPhoneProof(check.phone, now));
  return book({ db, proofs, now }, request);
}

async function book(
  { db, proofs, now }: Required<Context>,
  request: BookingRequest,
): Promise<BookingResult> {
  const result = await createAppointment(db, request, now);
  if (result.ok) proofs.clear();
  return result;
}
