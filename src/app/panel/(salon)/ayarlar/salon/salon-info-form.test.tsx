import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { submitSalonInfo } from "./actions";
import { SalonInfoForm } from "./salon-info-form";

vi.mock("./actions", () => ({ submitSalonInfo: vi.fn() }));

afterEach(cleanup);

test("a wrong number is pointed out at its field, then saved", async () => {
  vi.mocked(submitSalonInfo).mockResolvedValueOnce({
    ok: false,
    error: "invalid_salon_phone",
  });
  render(
    <SalonInfoForm
      info={{
        name: "Deneme Berber",
        phone: "+903805231234",
        address: null,
        instagram: null,
      }}
    />,
  );
  const phone = screen.getByLabelText("Telefon") as HTMLInputElement;
  expect(phone.value).toBe("0380 523 12 34");
  fireEvent.change(phone, { target: { value: "523" } });
  fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
  await screen.findByRole("alert");
  expect(phone.getAttribute("aria-invalid")).toBe("true");

  vi.mocked(submitSalonInfo).mockResolvedValueOnce({ ok: true });
  fireEvent.change(phone, { target: { value: "0380 111 22 33" } });
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Kaydet" }));
  expect((await screen.findByRole("status")).textContent).toBe("Kaydedildi.");
  expect(submitSalonInfo).toHaveBeenLastCalledWith({
    name: "Deneme Berber",
    phone: "0380 111 22 33",
    address: "",
    instagram: "",
  });
});
