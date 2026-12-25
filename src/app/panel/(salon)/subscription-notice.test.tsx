import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { SubscriptionNotice } from "./subscription-notice";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
const now = new Date("2027-01-20T09:00:00Z");
const text = (subscriptionEndsOn: string | null, subscriptionActive = true) =>
  render(
    <SubscriptionNotice
      salon={{ subscriptionActive, subscriptionEndsOn }}
      now={now}
    />,
  ).container.textContent;

test("the owner hears of the end a week before, and once it has come", () => {
  vi.stubEnv("CONTACT_PHONE", "");
  expect(text(null)).toBe("");
  expect(text("2027-01-28")).toBe("");
  expect(text("2027-01-27")).toContain("son günü 27 Ocak Çarşamba.");
  expect(text("2027-01-20")).toContain("son günü 20 Ocak Çarşamba.");
  expect(text("2027-01-19", false)).toMatch(/^Aboneliğiniz kapalı/);
  vi.stubEnv("CONTACT_PHONE", "05001112233");
  expect(text(null, false)).toContain("Yenilemek için arayın: 0500 111 22 33");
});
