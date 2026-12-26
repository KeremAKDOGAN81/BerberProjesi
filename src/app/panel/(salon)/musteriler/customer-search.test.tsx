import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Customer, CustomerAppointment } from "@/lib/customers";
import { submitEntryChange } from "../owner-actions";
import { findCustomers, submitRemoveCustomer } from "./actions";
import { CustomerSearch } from "./customer-search";

vi.mock("./actions", () => ({
  findCustomers: vi.fn(),
  submitRemoveCustomer: vi.fn(),
}));
vi.mock("../owner-actions", () => ({ submitEntryChange: vi.fn() }));

const appointment = (
  extra: Partial<CustomerAppointment> = {},
): CustomerAppointment => ({
  id: "ileri",
  startsAt: "2099-03-02T07:00:00Z",
  endsAt: "2099-03-02T07:30:00Z",
  status: "booked",
  customerName: "Ayşe Deneme",
  serviceName: "Saç",
  staffName: "Usta Bir",
  ...extra,
});
const ayse: Customer = {
  name: "Ayşe Deneme",
  phone: "+905001112233",
  visits: 4,
  noShows: 1,
  ahead: [appointment()],
  before: [
    appointment({
      id: "eski",
      startsAt: "2026-01-05T07:00:00Z",
      endsAt: "2026-01-05T07:30:00Z",
      status: "no_show",
      customerName: "Can Deneme",
    }),
  ],
};
const answer = (customers: Customer[], hasMore = false) =>
  vi.mocked(findCustomers).mockResolvedValue({ ok: true, customers, hasMore });
const search = (text: string) => {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Ara" }));
};

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(cleanup);

test("a found customer can be called, booked again and moved", async () => {
  answer([ayse]);
  render(<CustomerSearch canAdd />);
  search("ayşe");
  const card = within(await screen.findByRole("article"));
  expect(findCustomers).toHaveBeenCalledExactlyOnceWith("ayşe");
  expect(screen.getByRole("status").textContent).toBe("1 müşteri bulundu.");
  const to = (name: string) =>
    card.getByRole("link", { name }).getAttribute("href");
  expect(to("0500 111 22 33")).toBe("tel:+905001112233");
  expect(to("Yeni randevu")).toBe("/panel/randevu-ekle?musteri=ileri");
  expect(to("Taşı")).toBe("/panel/randevu-tasi/ileri?don=musteriler");
  expect(card.getByText("4 kez geldi")).toBeTruthy();
  expect(card.getByText("1 kez gelmedi")).toBeTruthy();
  expect(card.getByText(/Mart .* 10:00/)).toBeTruthy();
  // Someone else on the same number is named.
  expect(card.getByText("Saç, Usta Bir, Can Deneme")).toBeTruthy();
});

test("after a cancellation the search runs again", async () => {
  answer([ayse]);
  vi.mocked(submitEntryChange).mockResolvedValue({ ok: true });
  render(<CustomerSearch canAdd={false} />);
  search("ayşe");
  fireEvent.click(await screen.findByRole("button", { name: "İptal et" }));
  expect(screen.queryByRole("link", { name: "Yeni randevu" })).toBeNull();
  answer([{ ...ayse, ahead: [] }]);
  fireEvent.click(screen.getByRole("button", { name: "Evet, iptal et" }));
  expect(await screen.findByText("Gelecek randevusu yok")).toBeTruthy();
  expect(submitEntryChange).toHaveBeenCalledWith("ileri", "cancel");
  expect(findCustomers).toHaveBeenCalledTimes(2);
});

test("says so when nobody fits, too many do or it goes wrong", async () => {
  render(<CustomerSearch canAdd />);
  answer([]);
  search("yok");
  expect(await screen.findByText(/uyan müşteri yok/)).toBeTruthy();
  answer([ayse], true);
  search("a b");
  expect(await screen.findByText(/aramayı daraltın/)).toBeTruthy();
  vi.mocked(findCustomers).mockResolvedValue({ ok: false, error: "too_short" });
  search("a");
  expect((await screen.findByRole("alert")).textContent).toMatch(/en az 2/);
  vi.mocked(findCustomers).mockRejectedValue(new Error());
  search("ayşe");
  expect(await screen.findByText(/Aranamadı/)).toBeTruthy();
});

test("details are deleted only when asked twice, and never with one ahead", async () => {
  answer([ayse]);
  render(<CustomerSearch canAdd />);
  search("ayşe");
  const ask = async () =>
    fireEvent.click(
      await screen.findByRole("button", { name: "Bilgilerini sil" }),
    );
  await ask();
  expect(screen.getByText(/gelecek randevusu var/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Evet, sil" })).toBeNull();

  cleanup();
  answer([{ ...ayse, ahead: [] }]);
  render(<CustomerSearch canAdd />);
  search("ayşe");
  await ask();
  expect(submitRemoveCustomer).not.toHaveBeenCalled();
  answer([]);
  vi.mocked(submitRemoveCustomer).mockResolvedValue({ ok: true });
  fireEvent.click(screen.getByRole("button", { name: "Evet, sil" }));
  expect(await screen.findByText("Silindi: Ayşe Deneme")).toBeTruthy();
  expect(submitRemoveCustomer).toHaveBeenCalledExactlyOnceWith("eski");
  expect(screen.queryByRole("article")).toBeNull();
});
