import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { ScheduleEntry } from "@/lib/day-schedule";
import { DayList } from "./day-list";

afterEach(cleanup);

const entry = (extra: Partial<ScheduleEntry>): ScheduleEntry => ({
  id: "1",
  kind: "appointment",
  status: "booked",
  startsAt: "2027-03-01T07:00:00Z",
  endsAt: "2027-03-01T07:30:00Z",
  staffId: "bir",
  customerName: "Ayşe Deneme",
  serviceName: "Saç",
  phone: null,
  ...extra,
});
const show = (entries: ScheduleEntry[], now = "2027-03-01T07:10:00Z") =>
  render(
    <DayList
      schedule={{ staff: [{ id: "bir", name: "Usta Bir" }], entries }}
      showStaff
      now={new Date(now)}
    />,
  );

test("shows Istanbul times, the current customer and a callable number", () => {
  show([
    entry({ phone: "+905001112233" }),
    entry({
      id: "2",
      startsAt: "2027-03-01T08:00:00Z",
      endsAt: "2027-03-01T09:00:00Z",
      customerName: "Ali Deneme",
      status: "no_show",
    }),
  ]);
  const [first, second] = screen.getAllByRole("listitem");
  expect(first.textContent).toContain("10:00");
  expect(first.getAttribute("aria-current")).toBe("time");
  const call = within(first).getByRole("link", { name: "0500 111 22 33" });
  expect(call.getAttribute("href")).toBe("tel:+905001112233");
  expect(second.getAttribute("aria-current")).toBeNull();
  expect(within(second).queryByRole("link")).toBeNull();
  expect(second.textContent).toContain("Gelmedi");
});

test("blocked hours and empty days are named", () => {
  show([
    entry({ kind: "block", customerName: null, serviceName: null }),
  ]);
  expect(screen.getByText("Kapalı")).toBeDefined();
  cleanup();
  show([]);
  expect(screen.getByText("Bu günde randevu yok.")).toBeDefined();
});
