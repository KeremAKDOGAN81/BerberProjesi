import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { submitAppointment } from "../owner-actions";
import { AppointmentForm } from "./appointment-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../owner-actions", () => ({ submitAppointment: vi.fn() }));

afterEach(cleanup);

// Only "bir" does the first service on the list.
const options = {
  services: [
    { id: "boya", name: "Boya", durationMinutes: 120 },
    { id: "sac", name: "Saç", durationMinutes: 30 },
  ],
  staff: [
    { id: "bir", name: "Usta Bir", serviceIds: ["boya", "sac"] },
    { id: "iki", name: "Usta İki", serviceIds: ["sac"] },
  ],
};
const value = (label: string) =>
  (screen.getByLabelText(label) as HTMLInputElement).value;

test("an hour picked in the calendar only needs a name", async () => {
  vi.mocked(submitAppointment).mockResolvedValue({ ok: true });
  render(
    <AppointmentForm
      options={options}
      today="2027-03-01"
      initialDate="2027-03-02"
      initialStaffId="iki"
      initialTime="14:30"
    />,
  );
  // A service this person performs, so the choice of person stands.
  expect(value("Hizmet")).toBe("sac");
  expect(value("Çalışan")).toBe("iki");
  expect(value("Gün")).toBe("2027-03-02");
  expect(value("Saat")).toBe("14:30");

  fireEvent.change(screen.getByLabelText("Müşterinin adı"), {
    target: { value: "Ayşe Deneme" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Randevu ekle" }));
  await vi.waitFor(() => expect(push).toHaveBeenCalled());
  expect(submitAppointment).toHaveBeenCalledExactlyOnceWith({
    serviceId: "sac",
    staffId: "iki",
    date: "2027-03-02",
    time: "14:30",
    customerName: "Ayşe Deneme",
    phone: "",
  });
});

test("opened from the button, the time is still to be chosen", () => {
  render(
    <AppointmentForm
      options={options}
      today="2027-03-01"
      initialDate="2027-03-01"
    />,
  );
  expect(value("Hizmet")).toBe("boya");
  expect(value("Çalışan")).toBe("bir");
  expect(value("Saat")).toBe("");
});
