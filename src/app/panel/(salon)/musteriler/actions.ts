"use server";

import { revalidatePath } from "next/cache";
import {
  removeCustomer,
  searchCustomers,
  type CustomerSearchResult,
  type RemoveCustomerResult,
} from "@/lib/customers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

// Each library function checks that the signed-in person is the owner.
const clients = async () => ({
  session: await createSessionClient(),
  db: createAdminClient(),
});

/**
 * Sent like a form and never as an address, so that names and numbers stay
 * out of logs and the browser's history.
 */
export async function findCustomers(
  text: string,
): Promise<CustomerSearchResult> {
  return searchCustomers(await clients(), text);
}

export async function submitRemoveCustomer(
  appointmentId: string,
): Promise<RemoveCustomerResult> {
  const result = await removeCustomer(await clients(), appointmentId);
  // The calendar shows the name too.
  if (result.ok) revalidatePath("/panel", "layout");
  return result;
}
