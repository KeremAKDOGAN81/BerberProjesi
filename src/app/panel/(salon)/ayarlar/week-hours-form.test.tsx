import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { DayHours } from "@/lib/hours-settings";
import { submitWeek } from "./team-actions";
import { WeekHoursForm } from "./week-hours-form";

vi.mock("./team-actions", () => ({ submitWeek: vi.fn() }));
const submit = vi.mocked(submitWeek);
afterEach(cleanup);

const nine: DayHours = { mode: "open", from: "09:00", to: "19:00" };
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

test("one day's hours can be given to every open day, then saved", async () => {
  submit.mockResolvedValue({ ok: true });
  render(
    <WeekHoursForm
      staffId={null}
      week={[nine, nine, nine, nine, nine, nine, { mode: "off" }]}
    />,
  );
  expect(screen.queryByText(/henüz kaydedilmedi/)).toBeNull();
  click(/^Pazartesi/);
  type("Açılış", "10:00");
  screen.getByText(/henüz kaydedilmedi/);
  click("Açık bütün günlere uygula");
  click("Saatleri kaydet");
  await screen.findByText("Kaydedildi.");
  const ten = { ...nine, from: "10:00" };
  expect(submit).toHaveBeenCalledExactlyOnceWith(null, [
    ten,
    ten,
    ten,
    ten,
    ten,
    ten,
    { mode: "off" },
  ]);
  await waitFor(() =>
    expect(screen.queryByText(/henüz kaydedilmedi/)).toBeNull(),
  );
});

test("explains hours that end before they start; midnight is fine", () => {
  render(
    <WeekHoursForm staffId="x" week={Array(7).fill({ mode: "default" })} />,
  );
  click(/^Salı/);
  fireEvent.click(screen.getByRole("radio", { name: "Özel saat" }));
  type("Bitiş", "08:00");
  expect(screen.getByRole("alert").textContent).toMatch(/sonra olmalı/);
  type("Bitiş", "00:00");
  expect(screen.queryByRole("alert")).toBeNull();
  screen.getByRole("button", { name: /^Salı\s*09:00 - 00:00/ });
});
