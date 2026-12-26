import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { submitSmsLimit } from "../actions";
import { LimitForm } from "./limit-form";

vi.mock("../actions", () => ({ submitSmsLimit: vi.fn() }));
afterEach(cleanup);

test("a changed limit is saved, an empty field is not taken for zero", async () => {
  vi.mocked(submitSmsLimit).mockResolvedValue({ ok: true });
  render(<LimitForm limit={300} />);
  const field = screen.getByLabelText("Bir günde en çok");
  const save = () =>
    fireEvent.click(screen.getByRole("button", { name: "Sınırı kaydet" }));
  expect(screen.queryByRole("button")).toBeNull();
  fireEvent.change(field, { target: { value: "500" } });
  save();
  expect(await screen.findByText("Kaydedildi.")).toBeTruthy();
  expect(submitSmsLimit).toHaveBeenLastCalledWith(500);

  vi.mocked(submitSmsLimit).mockResolvedValue({
    ok: false,
    error: "invalid_sms_limit",
  });
  fireEvent.change(field, { target: { value: "" } });
  save();
  expect((await screen.findByRole("alert")).textContent).toMatch(/0 ile/);
  expect(submitSmsLimit).toHaveBeenLastCalledWith(NaN);
});
