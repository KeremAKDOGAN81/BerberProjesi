"use server";

import { redirect } from "next/navigation";
import { sendLoginCode, signIn, type LoginResult } from "@/lib/panel-login";
import type { SendCodeResult } from "@/lib/phone-code";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { visitorAddress } from "@/lib/visitor-address";

export async function requestLoginCode(phone: string): Promise<SendCodeResult> {
  return sendLoginCode(createAdminClient(), {
    phone,
    requester: await visitorAddress(),
  });
}

export async function submitLoginCode(
  phone: string,
  code: string,
): Promise<LoginResult> {
  const result = await signIn(
    createAdminClient(),
    await createSessionClient(),
    { phone, code },
  );
  if (!result.ok) return result;
  redirect("/panel");
}

export async function signOut() {
  await (await createSessionClient()).auth.signOut({ scope: "local" });
  redirect("/panel/giris");
}
