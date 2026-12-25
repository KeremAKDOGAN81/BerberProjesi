import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { submitSubscriptionEnd } from "./actions";
import { SubscriptionEndForm } from "./salon-controls";

vi.mock("./actions", () => ({ submitSubscriptionEnd: vi.fn() }));
const submit = vi.mocked(submitSubscriptionEnd);
afterEach(cleanup);

const show = (endsOn: string | null) =>
  render(
    <SubscriptionEndForm salonId="bir" endsOn={endsOn} today="2027-01-20" />,
  );
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const field = () =>
  screen.getByLabelText("Aboneliğin son günü") as HTMLInputElement;

test("a paid month is added to what is left, never to the past", async () => {
  submit.mockResolvedValue({ ok: true });
  show("2027-01-25");
  click("1 ay ekle");
  expect(field().value).toBe("2027-02-25");
  click("Son günü kaydet");
  await screen.findByText("Kaydedildi.");
  expect(submit).toHaveBeenCalledExactlyOnceWith("bir", "2027-02-25");

  cleanup();
  show("2026-11-01");
  click("1 yıl ekle");
  expect(field().value).toBe("2028-01-20");
});

test("an emptied field means no end; a wrong day is explained", async () => {
  submit.mockReset();
  submit.mockResolvedValueOnce({ ok: false, error: "invalid_end_date" });
  show("2027-01-25");
  fireEvent.change(field(), { target: { value: "2027-01-01" } });
  click("Son günü kaydet");
  expect((await screen.findByRole("alert")).textContent).toMatch(/Bugün/);
  submit.mockResolvedValueOnce({ ok: true });
  fireEvent.change(field(), { target: { value: "" } });
  click("Süresiz yap");
  await screen.findByText("Kaydedildi.");
  expect(submit).toHaveBeenLastCalledWith("bir", null);
});
