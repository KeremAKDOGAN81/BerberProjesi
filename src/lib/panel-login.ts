import type { SupabaseClient } from "@supabase/supabase-js";
import { findActiveAccount } from "./panel-account";
import { normalizePhone } from "./phone";
import {
  checkPhoneCode,
  sendPhoneCode,
  type CheckCodeResult,
  type SendCodeResult,
} from "./phone-code";
import { sendSms } from "./sms";

/**
 * Sends a sign-in code. An unknown number gets the same answer but no SMS, so
 * the form cannot be used to find out who works at a salon.
 */
export async function sendLoginCode(
  db: SupabaseClient,
  input: { phone: string; requester: string },
  send = sendSms,
): Promise<SendCodeResult> {
  const phone = normalizePhone(String(input.phone));
  if (!phone) return { ok: false, error: "invalid_phone" };
  const known = (await findActiveAccount(db, phone)) !== null;
  return sendPhoneCode(
    db,
    {
      phone,
      purpose: "panel",
      requester: input.requester,
      salonId: null,
      isSilent: !known,
    },
    send,
  );
}

export type LoginResult =
  { ok: true } | Extract<CheckCodeResult, { ok: false }>;

/**
 * Checks the code and opens a Supabase session on `session`. `db` needs
 * server-side rights; `session` is the visitor's own client.
 */
export async function signIn(
  db: SupabaseClient,
  session: SupabaseClient,
  input: { phone: string; code: string },
): Promise<LoginResult> {
  const check = await checkPhoneCode(db, { ...input, purpose: "panel" });
  if (!check.ok) return check;

  // Access may have been taken away since the code was sent.
  const userId = await findActiveAccount(db, check.phone);
  if (!userId) return { ok: false, error: "expired" };

  const user = await db.auth.admin.getUserById(userId);
  if (user.error) throw new Error("Could not load login");
  // Creates a one-time token without sending any e-mail.
  const link = await db.auth.admin.generateLink({
    type: "magiclink",
    email: user.data.user.email!,
  });
  if (link.error) throw new Error("Could not create session token");
  const { error } = await session.auth.verifyOtp({
    token_hash: link.data.properties.hashed_token,
    type: "email",
  });
  if (error) throw new Error("Could not open session");
  return { ok: true };
}
