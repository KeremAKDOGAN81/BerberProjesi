import type { SupabaseClient } from "@supabase/supabase-js";
// The extension lets scripts/add-login.mts run this file directly in Node.
import { normalizePhone } from "./phone.ts";

export type PanelRole = { staffId: string } | { siteAdmin: true };

/** Two people in one salon cannot share a login. */
export class PhoneInUseError extends Error {}

/**
 * Lets the owner of a phone number sign in to the panel in the given role.
 * Needs a server-side client; the caller must check who is asking.
 */
export async function givePanelAccess(
  db: SupabaseClient,
  phoneInput: string,
  role: PanelRole,
): Promise<string> {
  const phone = normalizePhone(phoneInput);
  if (!phone) throw new Error("Not a Turkish mobile number");

  const userId =
    (await findAccount(db, phone)) ?? (await createAccount(db, phone));

  if ("staffId" in role) {
    const { data, error } = await db
      .from("staff")
      .update({ user_id: userId })
      .eq("id", role.staffId)
      .select("id");
    if (error?.code === "23505") throw new PhoneInUseError();
    if (error) throw new Error(`Could not link staff (${error.code})`);
    if (!data.length) throw new Error("Staff member not found");
  } else {
    const { error } = await db
      .from("site_admins")
      .upsert({ user_id: userId }, { ignoreDuplicates: true });
    if (error) throw new Error(`Could not add administrator (${error.code})`);
  }
  return userId;
}

async function findAccount(
  db: SupabaseClient,
  phone: string,
): Promise<string | null> {
  const { data, error } = await db
    .from("panel_accounts")
    .select("user_id")
    .eq("phone", phone)
    .maybeSingle();
  if (error) throw new Error(`Could not look up account (${error.code})`);
  return data?.user_id ?? null;
}

async function createAccount(
  db: SupabaseClient,
  phone: string,
): Promise<string> {
  // Supabase opens sessions by e-mail. This address cannot receive anything;
  // people only ever use their phone number.
  const { data, error } = await db.auth.admin.createUser({
    email: `${crypto.randomUUID()}@panel.invalid`,
    email_confirm: true,
  });
  if (error) throw new Error(`Could not create login (${error.code})`);

  const account = await db
    .from("panel_accounts")
    .insert({ user_id: data.user.id, phone });
  if (account.error) {
    await db.auth.admin.deleteUser(data.user.id);
    throw new Error(`Could not save account (${account.error.code})`);
  }
  return data.user.id;
}

/** The login behind a phone number, if it still opens anything. */
export async function findActiveAccount(
  db: SupabaseClient,
  phone: string,
): Promise<string | null> {
  const userId = await findAccount(db, phone);
  if (!userId) return null;
  const [staff, admins] = await Promise.all([
    db
      .from("staff")
      .select("id")
      .eq("user_id", userId)
      .eq("is_active", true)
      .limit(1),
    db.from("site_admins").select("user_id").eq("user_id", userId),
  ]);
  if (staff.error || admins.error) throw new Error("Could not check access");
  return staff.data.length || admins.data.length ? userId : null;
}
