import { expect, test } from "vitest";
import { addMonths, daysLeft, isSubscribed } from "./subscription";

const row = (ends: string | null, active = true) => ({
  subscription_active: active,
  subscription_ends_on: ends,
});

test("the last day counts until Istanbul's midnight", () => {
  const evening = new Date("2027-01-31T20:59:00Z"); // 23:59 in Istanbul
  const midnight = new Date("2027-01-31T21:00:00Z");
  expect(isSubscribed(row("2027-01-31"), evening)).toBe(true);
  expect(isSubscribed(row("2027-01-31"), midnight)).toBe(false);
  expect(daysLeft("2027-01-31", evening)).toBe(0);
  expect(daysLeft("2027-01-31", midnight)).toBe(-1);
  expect(daysLeft("2027-02-07", midnight)).toBe(6);
});

test("no end date never runs out; closed by hand stays closed", () => {
  const now = new Date("2030-01-01T09:00:00Z");
  expect(isSubscribed(row(null), now)).toBe(true);
  expect(isSubscribed(row(null, false), now)).toBe(false);
  expect(isSubscribed(row("2031-01-01", false), now)).toBe(false);
});

test("a month later is the same day, or the last one there is", () => {
  expect(addMonths("2026-12-25", 1)).toBe("2027-01-25");
  expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  expect(addMonths("2028-02-29", 12)).toBe("2029-02-28");
});
