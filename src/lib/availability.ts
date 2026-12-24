import {
  addDays,
  isCalendarDate,
  istanbulDate,
  istanbulInstant,
  toMinutes,
} from "./istanbul-time";

export const SLOT_MINUTES = 30;
export const MAX_DAYS_AHEAD = 30;

/** Wall-clock times such as "09:00". */
export type ClockRange = { from: string; to: string };
export type InstantRange = { from: Date; to: Date };

export type StaffDay = {
  /** Null when the staff member does not work that day. */
  hours: ClockRange | null;
  breaks: ClockRange[];
  /** Appointments, blocked hours and time off. */
  busy: InstantRange[];
};

/** From today up to and including the 30th day ahead, by Istanbul's calendar. */
export function isBookableDate(date: string, now: Date): boolean {
  if (!isCalendarDate(date)) return false;
  const today = istanbulDate(now);
  return date >= today && date <= addDays(today, MAX_DAYS_AHEAD);
}

/**
 * Start times on :00 and :30 at which the whole service fits: inside working
 * hours, clear of breaks and anything busy, and still in the future.
 */
export function freeStartTimes(
  date: string,
  durationMinutes: number,
  day: StaffDay,
  now: Date,
): Date[] {
  if (!day.hours || !isBookableDate(date, now)) return [];

  const opens = toMinutes(day.hours.from);
  const closes = toMinutes(day.hours.to);
  const breaks = day.breaks.map((b) => [toMinutes(b.from), toMinutes(b.to)]);
  const starts: Date[] = [];

  for (
    let start = Math.ceil(opens / SLOT_MINUTES) * SLOT_MINUTES;
    start + durationMinutes <= closes;
    start += SLOT_MINUTES
  ) {
    const end = start + durationMinutes;
    if (breaks.some(([from, to]) => start < to && end > from)) continue;

    const startsAt = istanbulInstant(date, start);
    const endsAt = istanbulInstant(date, end);
    if (startsAt <= now) continue;
    if (day.busy.some((b) => startsAt < b.to && endsAt > b.from)) continue;

    starts.push(startsAt);
  }
  return starts;
}
