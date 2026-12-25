import type { SupabaseClient } from "@supabase/supabase-js";
import type { OwnerClients } from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";
import {
  instagramAccount,
  normalizeSalonPhone,
  type SalonContact,
} from "./salon-contact";
import { refuse, type SettingsResult } from "./settings-result";
import { cleanName } from "./team-settings";

export type SalonInfo = SalonContact & { name: string };

export async function loadSalonInfo(
  session: SupabaseClient,
  salonId: string,
): Promise<SalonInfo> {
  const { data, error } = await session
    .from("salons")
    .select("name, phone, address, instagram")
    .eq("id", salonId)
    .single<SalonInfo>();
  if (error) throw new Error("Could not load salon");
  return data;
}

/** Everything but the name may be left empty. */
export async function saveSalonInfo(
  { session }: Pick<OwnerClients, "session">,
  input: Record<keyof SalonInfo, string>,
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");

  const typed = (value: unknown) =>
    String(value ?? "")
      .trim()
      .replace(/\s+/g, " ");
  const name = cleanName(input.name);
  if (!name) return refuse("invalid_salon_name");
  const phone = typed(input.phone) && normalizeSalonPhone(typed(input.phone));
  if (phone === null) return refuse("invalid_salon_phone");
  const address = typed(input.address);
  if (address && (address.length < 5 || address.length > 200)) {
    return refuse("invalid_address");
  }
  const instagram =
    typed(input.instagram) && instagramAccount(typed(input.instagram));
  if (instagram === null) return refuse("invalid_instagram");

  const { data, error } = await session
    .from("salons")
    .update({
      name,
      phone: phone || null,
      address: address || null,
      instagram: instagram || null,
    })
    .eq("id", salonId)
    .select("id");
  if (error) throw new Error(`Could not save salon (${error.code})`);
  return data.length ? { ok: true } : refuse("changed");
}
