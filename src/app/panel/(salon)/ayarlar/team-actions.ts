"use server";

import { revalidatePath } from "next/cache";
import {
  addBreak,
  addTimeOff,
  removeHoursEntries,
  saveWeek,
  type DayHours,
} from "@/lib/hours-settings";
import { saveMinNotice } from "@/lib/min-notice";
import type { OwnerClients } from "@/lib/owner-schedule";
import type { SettingsResult } from "@/lib/settings-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import {
  addStaff,
  saveLoginPhone,
  saveStaffDetails,
  saveStaffServices,
  setStaffActive,
} from "@/lib/team-settings";

// Each library function checks that the signed-in person is the owner.
async function save(
  change: (clients: OwnerClients) => Promise<SettingsResult>,
): Promise<SettingsResult> {
  const result = await change({
    session: await createSessionClient(),
    db: createAdminClient(),
  });
  // Also after a refusal, so the owner sees what the record looks like now.
  revalidatePath("/panel", "layout");
  return result;
}

/** `staffId` is null for the salon itself, here and below. */
export async function submitWeek(staffId: string | null, week: DayHours[]) {
  return save((clients) => saveWeek(clients, staffId, week));
}

export async function submitBreak(
  staffId: string | null,
  input: { weekdays: number[]; from: string; to: string },
) {
  return save((clients) => addBreak(clients, staffId, input));
}

export async function submitMinNotice(minutes: number) {
  return save((clients) => saveMinNotice(clients, minutes));
}

export async function submitTimeOff(
  staffId: string | null,
  input: { firstDay: string; lastDay: string },
) {
  return save((clients) => addTimeOff(clients, staffId, input));
}

export async function submitRemoval(
  table: "breaks" | "time_off",
  ids: string[],
) {
  return save((clients) => removeHoursEntries(clients, table, ids));
}

export async function submitNewStaff(input: { name: string; phone: string }) {
  return save((clients) => addStaff(clients, input));
}

export async function submitStaffDetails(
  id: string,
  input: { name: string; isBookable: boolean },
) {
  return save((clients) => saveStaffDetails(clients, id, input));
}

export async function submitStaffServices(id: string, serviceIds: string[]) {
  return save((clients) => saveStaffServices(clients, id, serviceIds));
}

export async function submitStaffActive(id: string, isActive: boolean) {
  return save((clients) => setStaffActive(clients, id, isActive));
}

export async function submitLoginPhone(id: string, phone: string) {
  return save((clients) => saveLoginPhone(clients, id, phone));
}
