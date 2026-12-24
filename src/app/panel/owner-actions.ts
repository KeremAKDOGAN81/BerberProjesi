"use server";

import { revalidatePath } from "next/cache";
import {
  addAppointment,
  blockHours,
  changeEntry,
  type EntryChange,
  type NewAppointment,
  type NewBlock,
  type OwnerResult,
} from "@/lib/owner-schedule";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

// Each library function checks that the signed-in person is the owner.
async function clients() {
  return { session: await createSessionClient(), db: createAdminClient() };
}

export async function submitAppointment(
  input: NewAppointment,
): Promise<OwnerResult> {
  const result = await addAppointment(await clients(), input);
  if (result.ok) revalidatePath("/panel");
  return result;
}

export async function submitBlock(input: NewBlock): Promise<OwnerResult> {
  const result = await blockHours(await clients(), input);
  if (result.ok) revalidatePath("/panel");
  return result;
}

export async function submitEntryChange(
  id: string,
  change: EntryChange,
): Promise<OwnerResult> {
  const result = await changeEntry(await clients(), id, change);
  // Also after "changed", so the owner sees what the entry looks like now.
  revalidatePath("/panel");
  return result;
}
