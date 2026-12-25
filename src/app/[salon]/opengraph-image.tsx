import { linkPicture, linkPictureSize } from "@/lib/pictures";
import { getSalonPage } from "./get-salon-page";

export const size = linkPictureSize;
export const contentType = "image/png";
export const alt = "Salonun randevu sayfası";

/** What the salon's link looks like in WhatsApp or Instagram. */
export default async function SalonPicture({
  params,
}: {
  params: Promise<{ salon: string }>;
}) {
  const page = await getSalonPage((await params).salon);
  if (page.status === "not_found") return new Response(null, { status: 404 });
  const anHour = 3600; // the salon's name may change
  return page.status === "open"
    ? linkPicture(page.salon.name, "Randevu al", anHour)
    : linkPicture(page.name, "Salon sayfası", anHour);
}
