"use server";

import { revalidatePath } from "next/cache";
import { saveSalonInfo, type SalonInfo } from "@/lib/salon-info";
import type { SettingsResult } from "@/lib/settings-result";
import { createSessionClient } from "@/lib/supabase/server";

// The library function checks that the signed-in person is the owner.
export async function submitSalonInfo(
  input: Record<keyof SalonInfo, string>,
): Promise<SettingsResult> {
  const result = await saveSalonInfo(
    { session: await createSessionClient() },
    input,
  );
  // The name stands in the menu too.
  if (result.ok) revalidatePath("/panel", "layout");
  return result;
}
