"use server";

import { revalidatePath } from "next/cache";
import type { OwnerClients } from "@/lib/owner-schedule";
import type { SettingsResult } from "@/lib/settings-result";
import {
  addSalon,
  clearProblems,
  saveOwnerPhone,
  setCustomerSms,
  setSubscription,
  setSubscriptionEnd,
  type CustomerSms,
} from "@/lib/site-admin";
import { setDailySmsLimit } from "@/lib/sms-report";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

// Each library function checks that a site administrator is asking.
async function save(
  change: (clients: OwnerClients) => Promise<SettingsResult>,
): Promise<SettingsResult> {
  const result = await change({
    session: await createSessionClient(),
    db: createAdminClient(),
  });
  revalidatePath("/yonetim", "layout");
  return result;
}

export async function submitNewSalon(input: Parameters<typeof addSalon>[1]) {
  return save((clients) => addSalon(clients, input));
}

export async function submitSubscription(salonId: string, isActive: boolean) {
  return save((clients) => setSubscription(clients, salonId, isActive));
}

export async function submitSubscriptionEnd(
  salonId: string,
  endsOn: string | null,
) {
  return save((clients) => setSubscriptionEnd(clients, salonId, endsOn));
}

export async function submitClearProblems(until: string) {
  return save((clients) => clearProblems(clients, until));
}

export async function submitSmsLimit(limit: number) {
  return save((clients) => setDailySmsLimit(clients, limit));
}

export async function submitOwnerPhone(salonId: string, phone: string) {
  return save((clients) => saveOwnerPhone(clients, salonId, phone));
}

export async function submitCustomerSms(
  salonId: string,
  kind: CustomerSms,
  isOn: boolean,
) {
  return save((clients) => setCustomerSms(clients, salonId, kind, isOn));
}
