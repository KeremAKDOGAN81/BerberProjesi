import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/customer-sms";

export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    rules: { userAgent: "*", disallow: ["/panel", "/yonetim", "/api/"] },
    sitemap: site ? `${site}/sitemap.xml` : undefined,
  };
}
