import type { SupabaseClient } from "@supabase/supabase-js";
import type { OwnerClients } from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";
import { refuse, type SettingsResult } from "./settings-result";

/** Minutes an owner can choose from. Zero is no limit. */
export const noticeChoices = [0, 30, 60, 120, 180, 1440];

export async function loadMinNotice(
  session: SupabaseClient,
  salonId: string,
): Promise<number> {
  const { data, error } = await session
    .from("salons")
    .select("min_notice_minutes")
    .eq("id", salonId)
    .single<{ min_notice_minutes: number }>();
  if (error) throw new Error("Could not load the booking limit");
  return data.min_notice_minutes;
}

/** How long before an appointment customers may still book it. */
export async function saveMinNotice(
  { session, db }: OwnerClients,
  minutes: number,
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!noticeChoices.includes(minutes)) return refuse("invalid_request");
  const { error } = await db
    .from("salons")
    .update({ min_notice_minutes: minutes })
    .eq("id", salonId);
  if (error) throw new Error(`Could not save setting (${error.code})`);
  return { ok: true };
}
