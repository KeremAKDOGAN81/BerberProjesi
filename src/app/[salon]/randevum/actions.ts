"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import {
  cancelMyAppointment,
  confirmMyAppointments,
  requestMyAppointments,
  type CancelResult,
  type ConfirmListResult,
  type RequestListResult,
} from "@/lib/my-appointments";
import { notifyAppointment } from "@/lib/notifications";
import { proofCookie } from "@/lib/proof-cookie";
import { createAdminClient } from "@/lib/supabase/admin";
import { visitorAddress } from "@/lib/visitor-address";

const context = async () => ({
  db: createAdminClient(),
  proofs: await proofCookie("cancel"),
});

// Nothing is shown or cancelled without a verified number.

export async function requestList(
  slug: string,
  phone: string,
): Promise<RequestListResult> {
  return requestMyAppointments(
    await context(),
    { slug, phone },
    await visitorAddress(),
  );
}

export async function confirmList(
  slug: string,
  phone: string,
  code: string,
): Promise<ConfirmListResult> {
  return confirmMyAppointments(await context(), { slug, phone, code });
}

export async function submitCancel(
  slug: string,
  phone: string,
  id: string,
): Promise<CancelResult> {
  const { db, proofs } = await context();
  const result = await cancelMyAppointment(
    { db, proofs },
    {
      slug,
      phone,
      id,
    },
  );
  if (result.ok) {
    after(() =>
      notifyAppointment(db, {
        event: "cancelled",
        by: "customer",
        appointment: { id },
      }),
    );
    // The salon page shows the next free times.
    revalidatePath("/[salon]", "page");
  }
  return result;
}
