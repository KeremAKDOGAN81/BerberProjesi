"use server";

import { revalidatePath } from "next/cache";
import { setOwnerSms } from "@/lib/notifications";
import type { SettingsResult } from "@/lib/settings-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

// The library function checks that the signed-in person is the owner.
export async function submitOwnerSms(on: boolean): Promise<SettingsResult> {
  const result = await setOwnerSms(
    { session: await createSessionClient(), db: createAdminClient() },
    on,
  );
  if (result.ok) revalidatePath("/panel/ayarlar");
  return result;
}
