const clock = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  hour: "2-digit",
  minute: "2-digit",
});
// Calendar days have no time zone; they are handled as UTC midnights.
const longDay = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  weekday: "long",
});

/** An instant as Istanbul clock time, such as "10:30". */
export function formatClock(instant: string): string {
  return clock.format(new Date(instant));
}

/** "23:30" and 45 minutes as "00:15". */
export function clockAfter(time: string, minutes: number): string {
  const [hour, minute] = time.split(":").map(Number);
  const end = hour * 60 + minute + minutes;
  const two = (number: number) => String(number).padStart(2, "0");
  return `${two(Math.floor(end / 60) % 24)}:${two(end % 60)}`;
}

/** A YYYY-MM-DD day as "29 Aralık Salı". */
export function formatDay(date: string): string {
  return longDay.format(new Date(`${date}T00:00:00Z`));
}

const pastDay = (year?: "numeric") =>
  new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "long",
    year,
  });
const dayThisYear = pastDay();
const dayAndYear = pastDay("numeric");

/** An instant as "12 Kasım", with the year once that is no longer clear. */
export function formatPastDay(instant: string, now: Date): string {
  const at = new Date(instant);
  const isClear = now.getTime() - at.getTime() < 300 * 24 * 60 * 60_000;
  return (isClear ? dayThisYear : dayAndYear).format(at);
}

/** +905001112233 as "0500 111 22 33". */
export function formatPhone(phone: string): string {
  return phone.replace(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/, "0$1 $2 $3 $4");
}

/**
 * 1500 as "1.500 TL". In letters, because the typeface draws the lira sign
 * much like a pound sign.
 */
export function formatMoney(amount: number): string {
  const digits = new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${digits} TL`;
}

/** Index 0 is Monday, weekday 1 in the database. */
export const weekdayNames = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
];
export const shortWeekdayNames = [
  "Pzt",
  "Sal",
  "Çar",
  "Per",
  "Cum",
  "Cmt",
  "Paz",
];

const longMonth = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});

/** A YYYY-MM month as "Aralık 2026". */
export function formatMonth(month: string): string {
  return longMonth.format(new Date(`${month}-01T00:00:00Z`));
}

const count = new Intl.NumberFormat("tr-TR");

/** 1240 as "1.240". */
export const formatCount = (number: number) => count.format(number);
