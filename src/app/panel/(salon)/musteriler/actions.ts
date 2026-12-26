"use server";

import { searchCustomers, type CustomerSearchResult } from "@/lib/customers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

/**
 * Sent like a form and never as an address, so that names and numbers stay
 * out of logs and the browser's history.
 */
export async function findCustomers(
  text: string,
): Promise<CustomerSearchResult> {
  return searchCustomers(
    { session: await createSessionClient(), db: createAdminClient() },
    text,
  );
}
