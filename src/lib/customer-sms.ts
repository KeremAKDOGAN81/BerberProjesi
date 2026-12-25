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
    `Yarın (${withoutWeekday(dayOf(startsAt))}) saat ${formatClock(startsAt)} randevunuz var.`,
    "Gelemezseniz iptal edin:",
  );

/** `staffName` only when someone else takes over. */
export function movedText(
  salon: Salon,
  from: string,
  to: { startsAt: string; staffName?: string },
) {
  const [before, day] = [dayOf(from), dayOf(to.startsAt)];
  const staff = to.staffName && shorten(to.staffName, 25);
  if (Date.parse(from) === Date.parse(to.startsAt)) {
    return write(
      salon,
      `${before} ${formatClock(from)} randevunuzun yeni çalışanı: ${staff}.`,
    );
  }
  const message = `${withoutWeekday(before)} ${formatClock(from)} randevunuzun yeni saati: ${day} ${formatClock(to.startsAt)}`;
  // There is no room for both the name and the link.
  return staff
    ? write(salon, `${message}, çalışan ${staff}.`)
    : write(salon, `${message}.`, "İptal için:");
}

export const cancelledText = (salon: Salon, startsAt: string) =>
  write(
    salon,
    `${dayOf(startsAt)} ${formatClock(startsAt)} randevunuz salon tarafından iptal edildi.`,
  );

/** "26 Aralık Cumartesi" */
const dayOf = (startsAt: string) => formatDay(istanbulDate(new Date(startsAt)));
const withoutWeekday = (day: string) => day.replace(/ \S+$/, "");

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
