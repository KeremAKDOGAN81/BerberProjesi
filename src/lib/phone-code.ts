import { createHmac, randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizePhone } from "./phone";
import { reportProblem } from "./site-errors";
import { sendSms } from "./sms";

/** A code sent for one purpose does not work for another. */
export type CodePurpose = "booking" | "cancel" | "panel";

/** Never carries the code itself. */
export type SendCodeResult =
  | { ok: true }
  | { ok: false; error: "invalid_phone" | "wait" | "too_many" | "send_failed" };

export type CheckCodeResult =
  | { ok: true; phone: string }
  | { ok: false; error: "invalid_phone" | "wrong" | "expired" };

// Six digits are easy to try out, so the hash needs a key that is not in the
// database.
export function keyedHash(...parts: string[]): string {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Supabase settings are missing");
  return createHmac("sha256", key).update(JSON.stringify(parts)).digest("hex");
}

/**
 * Sends a new code. Needs a server-side client. `requester` is the visitor's
 * internet address, taken from the request on the server.
 */
export async function sendPhoneCode(
  db: SupabaseClient,
  input: { phone: string; purpose: CodePurpose; requester: string },
  send = sendSms,
): Promise<SendCodeResult> {
  const phone = normalizePhone(String(input.phone));
  if (!phone) return { ok: false, error: "invalid_phone" };

  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const { data, error } = await db.rpc("create_phone_code", {
    p_phone: phone,
    p_purpose: input.purpose,
    p_code_hash: keyedHash("code", phone, input.purpose, code),
    p_requester_hash: keyedHash("requester", input.requester),
  });
  if (error) throw new Error(`Could not create phone code (${error.code})`);
  if (data !== "ok") return { ok: false, error: data };

  try {
    await send(
      phone,
      `Onay kodunuz: ${code}. 5 dakika geçerli, kimseyle paylaşmayın.`,
    );
  } catch {
    // The provider's error may quote the message, so keep it out of the log.
    console.error("SMS could not be sent");
    await reportProblem(db, {
      place: "sms-code",
      kind: "send",
      message: "SMS could not be sent",
    });
    return { ok: false, error: "send_failed" };
  }
  return { ok: true };
}

/** Checks a code and uses it up. Needs a server-side client. */
export async function checkPhoneCode(
  db: SupabaseClient,
  input: { phone: string; purpose: CodePurpose; code: string },
): Promise<CheckCodeResult> {
  const phone = normalizePhone(String(input.phone));
  if (!phone) return { ok: false, error: "invalid_phone" };

  // A typing mistake such as a missing digit does not cost an attempt.
  const code = String(input.code).replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "wrong" };

  const { data, error } = await db.rpc("use_phone_code", {
    p_phone: phone,
    p_purpose: input.purpose,
    p_code_hash: keyedHash("code", phone, input.purpose, code),
  });
  if (error) throw new Error(`Could not check phone code (${error.code})`);
  return data === "ok" ? { ok: true, phone } : { ok: false, error: data };
}
