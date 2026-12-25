import { formatClock, formatDay } from "./format";
import { istanbulDate } from "./istanbul-time";
import { SMS_LENGTH } from "./sms";

// What customers read. Every message starts with the salon's name, because
// all salons share one sender.

type Salon = { name: string; slug: string };

/** The site's public address, or null where the server does not know it. */
export function siteUrl(): string | null {
  // Vercel fills this in by itself, also after the domain changes.
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (host) return `https://${host}`;
  return process.env.NODE_ENV === "production" ? null : "http://localhost:3000";
}

export const confirmationText = (salon: Salon, startsAt: string) =>
  write(
    salon,
    `${dayOf(startsAt)} ${formatClock(startsAt)} randevunuz alındı.`,
    "İptal için:",
  );

/** Goes out the evening before. */
export const reminderText = (salon: Salon, startsAt: string) =>
  write(
    salon,
    `Yarın (${dayOf(startsAt).replace(/ \S+$/, "")}) saat ${formatClock(startsAt)} randevunuz var.`,
    "Gelemezseniz iptal edin:",
  );

export const cancelledText = (salon: Salon, startsAt: string) =>
  write(
    salon,
    `${dayOf(startsAt)} ${formatClock(startsAt)} randevunuz salon tarafından iptal edildi.`,
  );

/** "26 Aralık Cumartesi" */
const dayOf = (startsAt: string) => formatDay(istanbulDate(new Date(startsAt)));

/** `linkLabel` adds the page where customers cancel by themselves. */
function write(salon: Salon, message: string, linkLabel?: string): string {
  const site = linkLabel && siteUrl();
  const link = site ? ` ${linkLabel} ${site}/${salon.slug}/randevum` : "";
  const rest = `: ${message}${link}`;
  // A long name must not turn one SMS into two, but it has to stay readable.
  return shorten(salon.name, Math.max(SMS_LENGTH - rest.length, 12)) + rest;
}

export const shorten = (name: string, length: number) =>
  name.length > length ? `${name.slice(0, length - 1).trimEnd()}…` : name;
