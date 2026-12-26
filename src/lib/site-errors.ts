import type { SupabaseClient } from "@supabase/supabase-js";
import { siteUrl } from "./customer-sms";
import { sendSms } from "./sms";
import { sendCountedSms } from "./sms-usage";

export type SiteProblem = {
  /** A route such as "/[salon]", or one of the site's own jobs. */
  place: string;
  /** What was being done, such as "render" or "action". */
  kind: string;
  message: string;
};

/** Takes out anything that looks like a phone number or an address. */
export function cleanMessage(message: string): string {
  return (
    message
      .replace(/\S+@\S+/g, "…")
      .replace(/\+?\d[\d\s()-]{5,}\d/g, "…")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 300) || "?"
  );
}

/**
 * Keeps a problem for the site administrator, who gets one SMS when the list
 * was empty until then and no more until it is cleared. Needs server rights.
 * Never throws. Only on the live site: elsewhere the console is enough.
 */
export async function reportProblem(
  db: SupabaseClient,
  { place, kind, message }: SiteProblem,
  send = sendSms,
): Promise<void> {
  if (process.env.NODE_ENV !== "production") return;
  try {
    const { data: isFirst, error } = await db.rpc("record_site_error", {
      p_place: place.slice(0, 200),
      p_kind: kind,
      p_message: cleanMessage(message),
    });
    if (error) throw new Error("Could not record the problem");
    if (isFirst) await tellAdministrators(db, send);
  } catch {
    console.error("A problem could not be recorded or passed on");
  }
}

async function tellAdministrators(db: SupabaseClient, send: typeof sendSms) {
  const admins = await db.from("site_admins").select("user_id");
  if (admins.error) throw new Error("Could not load administrators");
  const accounts = await db
    .from("panel_accounts")
    .select("phone")
    .in(
      "user_id",
      admins.data.map((admin) => admin.user_id),
    );
  if (accounts.error) throw new Error("Could not load phone numbers");
  const site = siteUrl();
  const text =
    "Salon Randevu sitesinde bir sorun oldu." +
    (site ? ` Ayrıntılar: ${site}/yonetim/hatalar` : "");
  await Promise.all(
    accounts.data.map(({ phone }) =>
      sendCountedSms(db, { salonId: null, kind: "alert" }, phone, text, send),
    ),
  );
}

/** Not problems of the site: visitors who leave, or an old page after an update. */
const HARMLESS = [
  /aborted/i,
  /closed early/i,
  /^Failed to find Server Action/,
  /^Invalid Server Actions request/,
];

export function isHarmless(message: string): boolean {
  return HARMLESS.some((pattern) => pattern.test(message));
}
