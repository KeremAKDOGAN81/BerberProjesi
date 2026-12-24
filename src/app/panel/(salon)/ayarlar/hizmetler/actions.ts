"use server";

import { revalidatePath } from "next/cache";
import {
  saveService,
  setServiceActive,
  type ServiceInput,
  type ServiceResult,
} from "@/lib/service-settings";
import { createSessionClient } from "@/lib/supabase/server";

const LIST = "/panel/ayarlar/hizmetler";

export async function submitService(
  id: string | null,
  input: ServiceInput,
): Promise<ServiceResult> {
  const result = await saveService(await createSessionClient(), id, input);
  revalidatePath(LIST, "layout");
  return result;
}

export async function submitServiceActive(
  id: string,
  isActive: boolean,
): Promise<ServiceResult> {
  const result = await setServiceActive(
    await createSessionClient(),
    id,
    isActive,
  );
  revalidatePath(LIST, "layout");
  return result;
}
