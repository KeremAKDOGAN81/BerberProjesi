import { linkPicture, linkPictureSize } from "@/lib/pictures";

export const size = linkPictureSize;
export const contentType = "image/png";
export const alt = "Salon Randevu";

export default function SitePicture() {
  const aDay = 24 * 3600;
  return linkPicture(
    "Elinizde makas varken de randevu alın",
    "Salon Randevu",
    aDay,
  );
}
