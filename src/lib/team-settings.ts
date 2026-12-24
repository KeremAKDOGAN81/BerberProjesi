import type { SupabaseClient } from "@supabase/supabase-js";
import { countUpcoming } from "./hours-settings";
import type { OwnerClients } from "./owner-schedule";
import { givePanelAccess, PhoneInUseError } from "./panel-account";
import { loadOwnedSalonId } from "./panel-session";
import { normalizePhone } from "./phone";
import { isUuid, refuse, type SettingsResult } from "./settings-result";

export type StaffSetting = {
  id: string;
  name: string;
  role: "owner" | "employee";
  isBookable: boolean;
  isActive: boolean;
  hasLogin: boolean;
  serviceIds: string[];
};

export async function loadTeam(
  session: SupabaseClient,
  salonId: string,
): Promise<StaffSetting[]> {
  const { data, error } = await session
    .from("staff")
    .select(
      "id, name, role, is_bookable, is_active, user_id, staff_services(service_id)",
    )
    .eq("salon_id", salonId);
  if (error) throw new Error("Could not load team");
  return data
    .map((row) => ({
      id: row.id as string,
      name: row.name as string,
      role: row.role as StaffSetting["role"],
      isBookable: row.is_bookable as boolean,
      isActive: row.is_active as boolean,
      hasLogin: row.user_id !== null,
      serviceIds: row.staff_services.map((s) => s.service_id as string),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

export const cleanName = (value: unknown) => {
  const name = String(value ?? "").trim().replace(/\s+/g, " ");
  return name.length >= 2 && name.length <= 100 ? name : null;
};

async function findStaff(
  session: SupabaseClient,
  salonId: string,
  id: unknown,
): Promise<StaffSetting | undefined> {
  if (!isUuid(id)) return undefined;
  return (await loadTeam(session, salonId)).find((s) => s.id === id);
}

export async function addStaff(
  clients: OwnerClients,
  input: { name: string; phone: string },
): Promise<SettingsResult> {
  const { session, db } = clients;
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  const name = cleanName(input.name);
  if (!name) return refuse("invalid_name");
  const phone = String(input.phone ?? "").trim();
  if (phone && !normalizePhone(phone)) return refuse("invalid_phone");

  const [created, services] = await Promise.all([
    session
      .from("staff")
      .insert({ salon_id: salonId, name })
      .select("id")
      .single(),
    session
      .from("services")
      .select("id")
      .eq("salon_id", salonId)
      .eq("is_active", true),
  ]);
  if (created.error || services.error) throw new Error("Could not add staff");
  const id = created.data.id as string;

  if (phone) {
    const access = await linkPhone(db, salonId, id, phone);
    if (!access.ok) {
      // Nothing refers to the new row yet, so take it back.
      await db.from("staff").delete().eq("id", id).eq("salon_id", salonId);
      return access;
    }
  }
  // Start with every service; the owner trims the list on the next page.
  const { error } = await db.rpc("set_staff_services", {
    p_salon_id: salonId,
    p_staff_id: id,
    p_service_ids: services.data.map((s) => s.id),
  });
  if (error) throw new Error(`Could not assign services (${error.code})`);
  return { ok: true, id };
}

export async function saveStaffDetails(
  { session }: Pick<OwnerClients, "session">,
  id: string,
  input: { name: string; isBookable: boolean },
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!isUuid(id)) return refuse("changed");
  const name = cleanName(input.name);
  if (!name) return refuse("invalid_name");
  return updateStaff(session, salonId, id, {
    name,
    is_bookable: input.isBookable === true,
  });
}

/** Staff are deactivated, never deleted: old appointments refer to them. */
export async function setStaffActive(
  { session }: Pick<OwnerClients, "session">,
  id: string,
  isActive: boolean,
  now = new Date(),
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  const staff = await findStaff(session, salonId, id);
  if (!staff) return refuse("changed");
  if (staff.role === "owner") return refuse("invalid_request");
  const result = await updateStaff(session, salonId, id, {
    is_active: isActive === true,
  });
  if (!result.ok || isActive) return result;
  return {
    ok: true,
    affected: await countUpcoming(session, salonId, id, {
      from: now.toISOString(),
    }),
  };
}

async function updateStaff(
  session: SupabaseClient,
  salonId: string,
  id: string,
  values: object,
): Promise<SettingsResult> {
  const { data, error } = await session
    .from("staff")
    .update(values)
    .eq("id", id)
    .eq("salon_id", salonId)
    .select("id");
  if (error) throw new Error(`Could not save staff (${error.code})`);
  return data.length ? { ok: true } : refuse("changed");
}

export async function saveStaffServices(
  { session, db }: OwnerClients,
  id: string,
  serviceIds: string[],
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!(await findStaff(session, salonId, id))) return refuse("changed");
  if (!Array.isArray(serviceIds) || !serviceIds.every(isUuid)) {
    return refuse("invalid_request");
  }
  // The function ignores services of other salons.
  const { error } = await db.rpc("set_staff_services", {
    p_salon_id: salonId,
    p_staff_id: id,
    p_service_ids: serviceIds,
  });
  if (error) throw new Error(`Could not save services (${error.code})`);
  return { ok: true };
}

/** The number a staff member signs in with. For the owner only. */
export async function loadLoginPhone(
  { session, db }: OwnerClients,
  id: string,
): Promise<string | null> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId || !isUuid(id)) return null;
  const staff = await db
    .from("staff")
    .select("user_id")
    .eq("id", id)
    .eq("salon_id", salonId)
    .maybeSingle();
  if (staff.error) throw new Error("Could not load staff");
  if (!staff.data?.user_id) return null;
  const account = await db
    .from("panel_accounts")
    .select("phone")
    .eq("user_id", staff.data.user_id)
    .maybeSingle();
  if (account.error) throw new Error("Could not load account");
  return account.data?.phone ?? null;
}

/** An empty phone takes panel access away; open sessions stop working too. */
export async function saveLoginPhone(
  { session, db }: OwnerClients,
  id: string,
  phoneInput: string,
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  const staff = await findStaff(session, salonId, id);
  if (!staff) return refuse("changed");
  // A typing mistake here would lock owners out of their own panel.
  if (staff.role === "owner") return refuse("invalid_request");

  const phone = String(phoneInput ?? "").trim();
  if (phone) return linkPhone(db, salonId, id, phone);
  const { error } = await db
    .from("staff")
    .update({ user_id: null })
    .eq("id", id)
    .eq("salon_id", salonId);
  if (error) throw new Error(`Could not remove access (${error.code})`);
  return { ok: true };
}

/** The caller must have checked who is asking. */
export async function linkPhone(
  db: SupabaseClient,
  salonId: string,
  staffId: string,
  phoneInput: string,
): Promise<SettingsResult> {
  const phone = normalizePhone(phoneInput);
  if (!phone) return refuse("invalid_phone");

  // A login opens one salon. Without this check an owner could pull someone
  // else's login into their own salon just by typing the number.
  const account = await db
    .from("panel_accounts")
    .select("user_id")
    .eq("phone", phone)
    .maybeSingle();
  if (account.error) throw new Error("Could not look up account");
  if (account.data) {
    const elsewhere = await db
      .from("staff")
      .select("id")
      .eq("user_id", account.data.user_id)
      .neq("salon_id", salonId)
      .eq("is_active", true)
      .limit(1);
    if (elsewhere.error) throw new Error("Could not look up account");
    if (elsewhere.data.length) return refuse("phone_in_use");
  }
  try {
    await givePanelAccess(db, phone, { staffId });
  } catch (cause) {
    if (cause instanceof PhoneInUseError) return refuse("phone_in_use");
    throw cause;
  }
  return { ok: true };
}
