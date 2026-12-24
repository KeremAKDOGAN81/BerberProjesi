import "server-only";
import { cache } from "react";
import { loadSalonPage } from "@/lib/salon-page";
import { createAdminClient } from "@/lib/supabase/admin";

/** Read once per request, for both the page and its title. */
export const getSalonPage = cache((slug: string) =>
  loadSalonPage(createAdminClient(), slug),
);
