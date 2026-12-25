import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { DaySchedule, ScheduleEntry } from "@/lib/day-schedule";
import { LeaveNotice } from "./leave-notice";

afterEach(cleanup);

const entry = (staffId: string, extra = {}): ScheduleEntry => ({
  id: Math.random().toString(),
  kind: "appointment",
  status: "booked",
  startsAt: "2027-03-01T07:00:00Z",
  endsAt: "2027-03-01T07:30:00Z",
  staffId,
  customerName: "Ayşe Deneme",
  serviceName: "Saç",
  phone: null,
  ...extra,
});
const show = (staff: DaySchedule["staff"], now = "2027-03-01T05:00:00Z") => {
  cleanup();
  const entries = [
    entry("bir"),
    entry("bir", { status: "no_show" }),
    entry("bir", { kind: "block" }),
    entry("iki"),
  ];
  return render(
    <LeaveNotice schedule={{ staff, entries }} now={new Date(now)} />,
  ).container.textContent;
};

test("names whose appointments are left standing", () => {
  const bir = { id: "bir", name: "Usta Bir" };
  const iki = { id: "iki", name: "Usta İki" };
  expect(show([bir, iki])).toBe("");
  expect(show([{ ...bir, away: "leave" }, iki])).toContain(
    "Usta Bir bu gün yok ama 1 randevusu duruyor.",
  );
  expect(screen.getByRole("link").getAttribute("href")).toBe(
    "/panel/izinli-randevular",
  );
  const closed = [bir, iki].map((s) => ({ ...s, away: "holiday" as const }));
  expect(show(closed)).toContain("2 randevusu duruyor");
  // Too late to do anything about it.
  expect(show(closed, "2027-03-01T08:00:00Z")).toBe("");
});
