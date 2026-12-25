import { siteUrl } from "@/lib/customer-sms";
import { posterPicture } from "@/lib/pictures";
import { requireOwner } from "@/lib/require-owner";
import { loadSalonInfo } from "@/lib/salon-info";

/** The poster itself, to show, print and download. */
export async function GET() {
  const { db, member } = await requireOwner();
  const site = siteUrl();
  if (!site) return new Response(null, { status: 404 });
  const { name, phone } = await loadSalonInfo(db, member.salon.id);
  return posterPicture({ name, phone, site, slug: member.salon.slug });
}
