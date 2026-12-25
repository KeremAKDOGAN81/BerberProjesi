import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { ScheduleEntry } from "@/lib/day-schedule";
import { DayBoard } from "./day-board";

vi.mock("./owner-actions", () => ({ submitEntryChange: vi.fn() }));

afterEach(cleanup);

const entry = (extra: Partial<ScheduleEntry>): ScheduleEntry => ({
  id: "1",
  kind: "appointment",
  status: "booked",
  startsAt: "2027-03-01T07:00:00Z", // 10:00 in Istanbul
  endsAt: "2027-03-01T07:30:00Z",
  staffId: "bir",
  customerName: "Ayşe Deneme",
  serviceName: "Saç",
  phone: null,
  ...extra,
});
const show = (entries: ScheduleEntry[], canEdit = false, bookable?: string[]) =>
  render(
    <DayBoard
      schedule={{
        staff: [
          { id: "bir", name: "Usta Bir" },
          { id: "iki", name: "Usta İki" },
        ],
        entries,
      }}
      date="2027-03-01"
      hours={{ from: 9 * 60, to: 19 * 60 }}
      canEdit={canEdit}
      bookable={bookable}
      now={new Date("2027-03-01T06:00:00Z")}
    />,
  );
const column = (name: string) => within(screen.getByRole("list", { name }));

test("each person has a column, placed by the clock", () => {
  show([
    entry({}),
    entry({
      id: "2",
      staffId: "iki",
      startsAt: "2027-03-01T08:00:00Z",
      endsAt: "2027-03-01T09:00:00Z",
      customerName: "Ali Deneme",
    }),
  ]);
  const ayse = column("Usta Bir").getByRole("listitem");
  const ali = column("Usta İki").getByRole("listitem");
  expect(ayse.textContent).toContain("10:00 - 10:30");
  expect(ali.textContent).toContain("Ali Deneme");
  // An hour later and twice as long.
  expect(parseFloat(ali.style.top)).toBe(2 * parseFloat(ayse.style.top));
  expect(parseFloat(ali.style.height)).toBe(2 * parseFloat(ayse.style.height));
});

test("work outside opening hours stretches the day", () => {
  show([
    entry({ startsAt: "2027-03-01T04:15:00Z", endsAt: "2027-03-01T04:45:00Z" }),
  ]);
  expect(screen.getByText("07:00")).toBeTruthy();
  expect(screen.getByText("19:00")).toBeTruthy();
});

test("the owner opens an entry for its number and buttons", () => {
  show([entry({ phone: "+905001112233" })], true);
  expect(screen.queryByRole("link")).toBeNull();
  const button = screen.getByRole("button", { name: /Ayşe Deneme/ });
  fireEvent.click(button);
  expect(screen.getByRole("link", { name: "0500 111 22 33" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "İptal et" })).toBeTruthy();
  fireEvent.keyDown(button, { key: "Escape" });
  expect(screen.queryByRole("link")).toBeNull();
});

test("an employee gets nothing to open on a colleague's appointment", () => {
  show([entry({})]);
  expect(screen.getByText("Ayşe Deneme")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("empty hours lead to a form filled in with that person and time", () => {
  show([entry({})], true, ["bir"]);
  const spots = column("Usta Bir").getAllByRole("link");
  // 09:00 to 19:00, less the half hour that is taken.
  expect(spots).toHaveLength(19);
  const spot = column("Usta Bir").getByRole("link", {
    name: "Usta Bir, 10:30, randevu ekle",
  });
  expect(spot.getAttribute("href")).toBe(
    "/panel/randevu-ekle?gun=2027-03-01&kisi=bir&saat=10%3A30",
  );
  expect(column("Usta Bir").queryByRole("link", { name: /10:00/ })).toBeNull();
  // Someone who has left or does no service cannot be booked.
  expect(column("Usta İki").queryByRole("link")).toBeNull();
});
