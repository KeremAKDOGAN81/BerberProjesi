import { istanbulDate } from "./istanbul-time";

export type SubscriptionRow = {
  subscription_active: boolean;
  subscription_ends_on: string | null;
};
export const subscriptionColumns = "subscription_active, subscription_ends_on";

/**
 * Whether a salon takes new appointments. Its last day still counts. The
 * database holds to the same rule when it writes one.
 */
export function isSubscribed(row: SubscriptionRow, now = new Date()): boolean {
  const endsOn = row.subscription_ends_on;
  return (
    row.subscription_active && (endsOn === null || endsOn >= istanbulDate(now))
  );
}

/** Whole days until the last one; zero on that day, negative after it. */
export function daysLeft(endsOn: string, now: Date): number {
  return (
    (Date.parse(endsOn) - Date.parse(istanbulDate(now))) / (24 * 60 * 60_000)
  );
}

/** The same day some months on, or the last of that month when it is shorter. */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const wanted = new Date(Date.UTC(year, month - 1 + months, day));
  if (wanted.getUTCDate() !== day) wanted.setUTCDate(0);
  return wanted.toISOString().slice(0, 10);
}
