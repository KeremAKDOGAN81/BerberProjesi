import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import type { ScheduleEntry } from "@/lib/day-schedule";
import { DaySummary } from "./day-summary";

afterEach(cleanup);

const entry = (
  from: string,
  to: string,
  customerName: string,
  extra: Partial<ScheduleEntry> = {},
): ScheduleEntry => ({
  id: from,
  kind: "appointment",
  status: "booked",
  startsAt: `2027-03-01T${from}:00+03:00`,
  endsAt: `2027-03-01T${to}:00+03:00`,
  staffId: "bir",
  customerName,
  serviceName: "Saç",
  phone: null,
  ...extra,
});
const day = [
  entry("09:00", "09:30", "Ayşe"),
  entry("10:00", "10:30", "Bora", { status: "no_show" }),
  entry("11:00", "12:00", "Can"),
  entry("12:00", "13:00", "", { kind: "block", customerName: null }),
  entry("14:00", "15:00", "Derya", { staffId: "iki" }),
];
const show = (entries: ScheduleEntry[], isToday: boolean) =>
  render(
    <DaySummary
      entries={entries}
      isToday={isToday}
      now={new Date("2027-03-01T11:15:00+03:00")}
    />,
  );
const card = (title: string) =>
  screen.getByText(title).parentElement!.textContent;

test("today shows who is in the chair and who is next", () => {
  show(day, true);
  expect(card("Toplam")).toBe("Toplam4 randevu1 bitti, 1 kaldı, 1 gelmedi");
  expect(card("Şu anda")).toBe("Şu andaCan12:00 bitiş");
  expect(card("Sıradaki")).toBe("Sıradaki14:00Derya");
});

test("another day shows its first and last appointment", () => {
  show(day, false);
  expect(card("Toplam")).toBe("Toplam4 randevu2 çalışanda");
  expect(card("İlk randevu")).toBe("İlk randevu09:00Ayşe");
  expect(card("Son randevu")).toBe("Son randevu14:00Derya");
});

test("a customer who did not come is not in the chair", () => {
  show([entry("11:00", "12:00", "Can", { status: "no_show" })], true);
  expect(card("Şu anda")).toContain("Boş");
  expect(card("Sıradaki")).toContain("Yok");
});

test("closed hours alone make no summary", () => {
  const { container } = show([day[3]], true);
  expect(container.textContent).toBe("");
});
