import type { SupabaseClient } from "@supabase/supabase-js";
import { istanbulDate } from "./istanbul-time";
import { sendSms, smsParts } from "./sms";

/** Why an SMS goes out. The database knows the same list. */
export type SmsKind =
  | "code"
  | "confirmation"
  | "reminder"
  /** The salon moved or cancelled an appointment. */
  | "change"
  /** To employees and the owner. */
  | "team"
  | "panel_code"
  /** To the site administrator, when something went wrong. */
  | "alert";

export type SmsPurpose = {
  /** Who it is sent for; null when that is no salon. */
  salonId: string | null;
  kind: SmsKind;
  now?: Date;
  /** Does everything but send, for a number that must not notice. */
  isSilent?: boolean;
};

/** Thrown instead of sending, once the day's limit is used up. */
export class SmsLimitError extends Error {
  constructor() {
    super("The daily SMS limit is used up");
  }
}

/**
 * Sends and counts an SMS. All of them go this way, so the limit covers
 * everything the site pays for. Needs server rights.
 */
export async function sendCountedSms(
  db: SupabaseClient,
  { salonId, kind, now = new Date(), isSilent = false }: SmsPurpose,
  phone: string,
  text: string,
  send = sendSms,
): Promise<void> {
  // Elsewhere nothing is paid for, and tests must not use up the real limit.
  if (process.env.NODE_ENV !== "production") {
    if (!isSilent) await send(phone, text);
    return;
  }
  const count = {
    p_salon_id: salonId,
    p_kind: kind,
    p_day: istanbulDate(now),
    p_parts: isSilent ? 0 : smsParts(text),
  };
  const { data: isAllowed, error } = await db.rpc("claim_sms", count);
  if (error) throw new Error(`Could not count SMS (${error.code})`);
  if (!isAllowed) throw new SmsLimitError();
  if (isSilent) return;
  try {
    await send(phone, text);
  } catch (cause) {
    // Not sent, so not paid for.
    await db.rpc("release_sms", count);
    throw cause;
  }
}

/** For the site's list of problems. */
export const smsProblem = (cause: unknown, message: string) =>
  cause instanceof SmsLimitError
    ? { kind: "limit", message: cause.message }
    : { kind: "send", message };
