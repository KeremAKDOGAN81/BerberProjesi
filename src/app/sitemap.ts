import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteUrl } from "@/lib/customer-sms";
import { loadListedSalons } from "@/lib/salon-page";
import { createAdminClient } from "@/lib/supabase/admin";

/** Tells search engines which pages there are. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = siteUrl();
  if (!site) return [];
  const slugs = await loadListedSalons(createAdminClient());
  return [{ url: site }, ...slugs.map((slug) => ({ url: `${site}/${slug}` }))];
}
