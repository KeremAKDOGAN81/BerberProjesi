/** A calendar file (iCalendar, RFC 5545) with one event and a reminder. */
export function calendarFile({
  title,
  startsAt,
  durationMinutes,
  now = new Date(),
}: {
  title: string;
  startsAt: string;
  durationMinutes: number;
  now?: Date;
}): string {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const text = title.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Salon Randevu//TR",
    "BEGIN:VEVENT",
    `UID:${stamp(start)}-${stamp(now)}@salon-randevu`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${text}`,
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** 2027-03-01T07:00:00.000Z becomes 20270301T070000Z. */
const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
