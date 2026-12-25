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

/** Minutes of the day. */
export type MinuteRange = { from: number; to: number };

/** Less than this cannot be pressed, nor used for a customer. */
const SMALLEST_SPOT = 10;

/**
 * The empty parts of a calendar column, cut at every half hour. One that
 * follows something busy starts right when that ends.
 */
export function emptySpots(
  from: number,
  to: number,
  busy: MinuteRange[],
): MinuteRange[] {
  const spots: MinuteRange[] = [];
  let at = from;
  while (at < to) {
    const taken = busy.find((b) => b.from <= at && b.to > at);
    if (taken) {
      at = taken.to;
      continue;
    }
    const next = Math.min(
      (Math.floor(at / SLOT_MINUTES) + 1) * SLOT_MINUTES,
      to,
      ...busy.filter((b) => b.from > at).map((b) => b.from),
    );
    if (next - at >= SMALLEST_SPOT) spots.push({ from: at, to: next });
    at = next;
  }
  return spots;
}

/** From today up to and including the 30th day ahead, by Istanbul's calendar. */
export function isBookableDate(date: string, now: Date): boolean {
  if (!isCalendarDate(date)) return false;
  const today = istanbulDate(now);
  return date >= today && date <= addDays(today, MAX_DAYS_AHEAD);
}

/**
 * Start times on :00 and :30 at which the whole service fits: inside working
 * hours, clear of breaks and anything busy, and still in the future, by at
 * least the notice if one is asked for.
 */
export function freeStartTimes(
  date: string,
  durationMinutes: number,
  day: StaffDay,
  now: Date,
  noticeMinutes = 0,
): Date[] {
  if (!day.hours || !isBookableDate(date, now)) return [];

  const opens = toMinutes(day.hours.from);
  const closes = toMinutes(day.hours.to);
  const breaks = day.breaks.map((b) => [toMinutes(b.from), toMinutes(b.to)]);
  const soonest = now.getTime() + noticeMinutes * 60_000;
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
    if (startsAt <= now || startsAt.getTime() < soonest) continue;
    if (day.busy.some((b) => startsAt < b.to && endsAt > b.from)) continue;

    starts.push(startsAt);
  }
  return starts;
}
