import type { SupabaseClient } from "@supabase/supabase-js";
import { isCalendarDate, istanbulDate } from "./istanbul-time";
import type { OwnerClients } from "./owner-schedule";
import { loadPanelSession } from "./panel-session";
import { normalizePhone } from "./phone";
import { isUuid, refuse, type SettingsResult } from "./settings-result";
import { isSlug } from "./slug";
import {
  addMonths,
  isSubscribed,
  subscriptionColumns,
  type SubscriptionRow,
} from "./subscription";
import { cleanName, linkPhone } from "./team-settings";

export type SalonRecord = {
  id: string;
  name: string;
  slug: string;
  /** What was set by hand. */
  subscriptionActive: boolean;
  /** The last paid day, or null for no end. */
  subscriptionEndsOn: string | null;
  /** Both together: whether it takes new appointments today. */
  isOpen: boolean;
  confirmationSms: boolean;
  reminderSms: boolean;
  createdAt: string;
  owner: { name: string; phone: string | null } | null;
};

// Row Level Security knows nothing of site administrators, so these functions
// use the server's own rights. Each one asks first who is signed in.
export async function isSiteAdmin(session: SupabaseClient): Promise<boolean> {
  return (await loadPanelSession(session))?.isSiteAdmin === true;
}

/** Every salon by name, or null for anyone but a site administrator. */
export async function loadSalons({
  session,
  db,
}: OwnerClients): Promise<SalonRecord[] | null> {
  if (!(await isSiteAdmin(session))) return null;
  const { data, error } = await db
    .from("salons")
    .select(
      `id, name, slug, ${subscriptionColumns}, confirmation_sms, reminder_sms,
       created_at, staff(name, user_id)`,
    )
    .eq("staff.role", "owner");
  if (error) throw new Error("Could not load salons");

  const userIds = data.flatMap((s) => s.staff.flatMap((o) => o.user_id ?? []));
  const accounts = await db
    .from("panel_accounts")
    .select("user_id, phone")
    .in("user_id", userIds);
  if (accounts.error) throw new Error("Could not load accounts");
  const phones = new Map(accounts.data.map((a) => [a.user_id, a.phone]));

  return data
    .map((salon) => {
      const [owner] = salon.staff;
      return {
        id: salon.id as string,
        name: salon.name as string,
        slug: salon.slug as string,
        subscriptionActive: salon.subscription_active as boolean,
        subscriptionEndsOn: salon.subscription_ends_on as string | null,
        isOpen: isSubscribed(salon as SubscriptionRow),
        confirmationSms: salon.confirmation_sms as boolean,
        reminderSms: salon.reminder_sms as boolean,
        createdAt: salon.created_at as string,
        owner: owner
          ? {
              name: owner.name as string,
              phone: (phones.get(owner.user_id) as string) ?? null,
            }
          : null,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

/** Opens a salon together with its owner's login. */
export async function addSalon(
  { session, db }: OwnerClients,
  input: { name: string; slug: string; ownerName: string; phone: string },
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  const name = cleanName(input.name);
  if (!name) return refuse("invalid_salon_name");
  const slug = String(input.slug ?? "").trim();
  if (!isSlug(slug)) return refuse("invalid_slug");
  const ownerName = cleanName(input.ownerName);
  if (!ownerName) return refuse("invalid_name");
  const phone = String(input.phone ?? "");
  if (!normalizePhone(phone)) return refuse("invalid_phone");

  const salon = await db
    .from("salons")
    .insert({ name, slug })
    .select("id")
    .single();
  // Taken by another salon, or one of the site's own addresses.
  if (salon.error?.code === "23505" || salon.error?.code === "23514") {
    return refuse("slug_taken");
  }
  if (salon.error) {
    throw new Error(`Could not add salon (${salon.error.code})`);
  }
  const id = salon.data.id as string;

  try {
    const [owner, hours] = await Promise.all([
      db
        .from("staff")
        .insert({ salon_id: id, name: ownerName, role: "owner" })
        .select("id")
        .single(),
      // A starting point; the owner sets the real hours.
      db.from("salon_hours").insert(
        [1, 2, 3, 4, 5, 6].map((weekday) => ({
          salon_id: id,
          weekday,
          opens_at: "09:00",
          closes_at: "19:00",
        })),
      ),
    ]);
    if (owner.error || hours.error) throw new Error("Could not set up salon");
    const access = await linkPhone(db, id, owner.data.id, phone);
    if (!access.ok) {
      await removeNewSalon(db, id);
      return access;
    }
  } catch (cause) {
    await removeNewSalon(db, id);
    throw cause;
  }
  return { ok: true, id };
}

/** Takes back a salon that was only half set up. Nobody has used it yet. */
async function removeNewSalon(db: SupabaseClient, id: string) {
  const { error } = await db.from("salons").delete().eq("id", id);
  if (error) throw new Error(`Could not undo adding salon (${error.code})`);
}

/** Closing only stops new appointments; every record stays. */
export async function setSubscription(
  { session, db }: OwnerClients,
  salonId: string,
  isActive: boolean,
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  if (!isUuid(salonId)) return refuse("changed");
  if (typeof isActive !== "boolean") return refuse("invalid_request");
  return updateSalon(db, salonId, { subscription_active: isActive });
}

const MAX_MONTHS_AHEAD = 60;

/** `endsOn` is the last day that counts; null for no end. */
export async function setSubscriptionEnd(
  { session, db }: OwnerClients,
  salonId: string,
  endsOn: string | null,
  now = new Date(),
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  if (!isUuid(salonId)) return refuse("changed");
  const today = istanbulDate(now);
  if (
    endsOn !== null &&
    (typeof endsOn !== "string" ||
      !isCalendarDate(endsOn) ||
      endsOn < today ||
      endsOn > addMonths(today, MAX_MONTHS_AHEAD))
  ) {
    return refuse("invalid_end_date");
  }
  return updateSalon(db, salonId, { subscription_ends_on: endsOn });
}

export type ProblemRecord = {
  id: string;
  place: string;
  kind: string;
  message: string;
  times: number;
  lastAt: string;
};

/** What went wrong lately, newest first, or null for anyone else. */
export async function loadProblems({
  session,
  db,
}: OwnerClients): Promise<ProblemRecord[] | null> {
  if (!(await isSiteAdmin(session))) return null;
  const { data, error } = await db
    .from("site_errors")
    .select("id, place, kind, message, times, lastAt:last_at")
    .order("last_at", { ascending: false });
  if (error) throw new Error("Could not load problems");
  return data;
}

/** Clears the list up to a moment, so nothing unseen is lost. */
export async function clearProblems(
  { session, db }: OwnerClients,
  until: string,
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  if (typeof until !== "string" || Number.isNaN(Date.parse(until))) {
    return refuse("invalid_request");
  }
  const { error } = await db.from("site_errors").delete().lte("last_at", until);
  if (error) throw new Error(`Could not clear problems (${error.code})`);
  return { ok: true };
}

const customerSmsColumns = {
  confirmation: "confirmation_sms",
  reminder: "reminder_sms",
};
export type CustomerSms = keyof typeof customerSmsColumns;

/** Whether a salon's customers get this kind of message. */
export async function setCustomerSms(
  { session, db }: OwnerClients,
  salonId: string,
  kind: CustomerSms,
  isOn: boolean,
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  if (!isUuid(salonId)) return refuse("changed");
  if (!Object.hasOwn(customerSmsColumns, kind) || typeof isOn !== "boolean") {
    return refuse("invalid_request");
  }
  return updateSalon(db, salonId, { [customerSmsColumns[kind]]: isOn });
}

async function updateSalon(
  db: SupabaseClient,
  salonId: string,
  values: object,
): Promise<SettingsResult> {
  const { data, error } = await db
    .from("salons")
    .update(values)
    .eq("id", salonId)
    .select("id");
  if (error) throw new Error(`Could not save salon (${error.code})`);
  return data.length ? { ok: true } : refuse("changed");
}

/** Owners cannot change their own number, so a mistake is corrected here. */
export async function saveOwnerPhone(
  { session, db }: OwnerClients,
  salonId: string,
  phone: string,
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  if (!isUuid(salonId)) return refuse("changed");
  const { data, error } = await db
    .from("staff")
    .select("id")
    .eq("salon_id", salonId)
    .eq("role", "owner")
    .order("created_at")
    .limit(1);
  if (error) throw new Error("Could not load owner");
  if (!data.length) return refuse("changed");
  return linkPhone(db, salonId, data[0].id, String(phone ?? ""));
}
