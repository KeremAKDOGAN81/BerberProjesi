// Salon times are Europe/Istanbul wall-clock times; the database stores UTC.

const MINUTE = 60_000;

const offsetFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Istanbul",
  timeZoneName: "longOffset",
});
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function offsetMinutes(instant: Date): number {
  const name = offsetFormat
    .formatToParts(instant)
    .find((part) => part.type === "timeZoneName")!.value;
  const match = name.match(/^GMT([+-])(\d{2}):(\d{2})$/);
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -minutes : minutes;
}

/** The calendar day in Istanbul at this instant, as YYYY-MM-DD. */
export function istanbulDate(instant: Date): string {
  return dateFormat.format(instant);
}

/** The instant at which Istanbul clocks show this many minutes past midnight. */
export function istanbulInstant(date: string, minutes: number): Date {
  const asUtc = Date.parse(`${date}T00:00:00Z`) + minutes * MINUTE;
  const guess = new Date(asUtc - offsetMinutes(new Date(asUtc)) * MINUTE);
  return new Date(asUtc - offsetMinutes(guess) * MINUTE);
}

export function isCalendarDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** 1 = Monday ... 7 = Sunday, as in the database. */
export function isoWeekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
}

/** "13:30" or "13:30:00" to minutes past midnight. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
