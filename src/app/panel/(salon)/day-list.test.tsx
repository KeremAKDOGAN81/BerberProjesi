import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { ScheduleEntry } from "@/lib/day-schedule";
import { DayList } from "./day-list";
import { submitEntryChange } from "./owner-actions";

vi.mock("./owner-actions", () => ({ submitEntryChange: vi.fn() }));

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
const show = (
  entries: ScheduleEntry[],
  now = "2027-03-01T07:10:00Z",
  canEdit = false,
) =>
  render(
    <DayList
      schedule={{ staff: [{ id: "bir", name: "Usta Bir" }], entries }}
      showStaff
      canEdit={canEdit}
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

test("blocked hours and an empty list are named", () => {
  show([entry({ kind: "block", customerName: null, serviceName: null })]);
  expect(screen.getByText("Kapalı")).toBeDefined();
  cleanup();
  show([]);
  expect(screen.getByText("Bu kişinin randevusu yok.")).toBeDefined();
});

test("employees get no buttons; owners get the ones that fit", () => {
  show([entry({})]);
  expect(screen.queryByRole("button")).toBeNull();
  cleanup();

  const names = () => screen.getAllByRole("button").map((b) => b.textContent);
  show([entry({})], "2027-03-01T06:00:00Z", true);
  expect(names()).toEqual(["İptal et"]);
  cleanup();
  show([entry({})], "2027-03-01T07:10:00Z", true);
  expect(names()).toEqual(["Gelmedi", "İptal et"]);
  expect(screen.getByRole("link", { name: "Taşı" }).getAttribute("href")).toBe(
    "/panel/randevu-tasi/1",
  );
  cleanup();
  show([entry({})], "2027-03-02T07:10:00Z", true);
  expect(screen.queryByRole("link", { name: "Taşı" })).toBeNull();
  cleanup();
  show([entry({ status: "no_show" })], "2027-03-01T09:00:00Z", true);
  expect(names()).toEqual(["Müşteri geldi"]);
});

test("cancelling asks first", async () => {
  vi.mocked(submitEntryChange).mockResolvedValue({ ok: true });
  show([entry({})], "2027-03-01T06:00:00Z", true);
  fireEvent.click(screen.getByRole("button", { name: "İptal et" }));
  expect(submitEntryChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Evet, iptal et" }));
  await screen.findByRole("button", { name: "İptal et" });
  expect(submitEntryChange).toHaveBeenCalledExactlyOnceWith("1", "cancel");
});
