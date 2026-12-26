import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Activity } from "react";
import {
  afterEach,
  beforeEach,
  expect,
  test,
  vi,
  type MockInstance,
} from "vitest";
import { submitBooking, submitBookingCode } from "./actions";
import { BookingFlow } from "./booking-flow";

vi.mock("./actions", () => ({
  submitBooking: vi.fn(),
  submitBookingCode: vi.fn(),
}));
const ask = vi.mocked(submitBooking);
const confirm = vi.mocked(submitBookingCode);
const fetchSlots = vi.fn();
let problems: MockInstance<typeof console.error>;

const salon = {
  name: "Deneme Berber",
  contact: { phone: null, address: null, instagram: null },
  services: [
    { id: "sac", name: "Saç", durationMinutes: 30, price: 300 },
    { id: "boya", name: "Boya", durationMinutes: 120, price: 1500 },
  ],
  staff: [
    { id: "bir", name: "Usta Bir", serviceIds: ["sac", "boya"] },
    { id: "iki", name: "Usta İki", serviceIds: ["sac"] },
  ],
  openWeekdays: [1, 2, 3, 4, 5, 6],
  hours: [{ weekday: 1, from: "09:00", to: "19:00" }],
};
const TEN = "2027-03-01T07:00:00.000Z"; // 10:00 in Istanbul

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const slotCalls = () =>
  fetchSlots.mock.calls.map(
    ([url]) => new URL(url, "http://test").searchParams,
  );

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as never;
  // Browsers have this and React's transitions use it; jsdom lacks it.
  vi.stubGlobal("CSS", { escape: (name: string) => name });
  ask.mockReset();
  ask.mockResolvedValue({ ok: false, error: "code_sent" });
  confirm.mockReset();
  fetchSlots.mockReset();
  fetchSlots.mockImplementation(async () => Response.json({ times: [TEN] }));
  vi.stubGlobal("fetch", fetchSlots);
  // 28 February 2027 is a Sunday, so the salon is closed today.
  problems = vi.spyOn(console, "error");
  render(<BookingFlow slug="deneme-berber" salon={salon} today="2027-02-28" />);
});
afterEach(() => {
  // React reports mistakes such as repeated keys here.
  expect(problems).not.toHaveBeenCalled();
  problems.mockRestore();
  cleanup();
});

async function reachDetails() {
  click(/^Saç/);
  click(/Fark etmez/);
  fireEvent.click(await screen.findByRole("button", { name: "10:00" }));
}
function fillAndAskForCode() {
  fireEvent.change(screen.getByLabelText("Ad soyad"), {
    target: { value: "Ayşe Deneme" },
  });
  fireEvent.change(screen.getByLabelText("Cep numarası"), {
    target: { value: "0500 111 22 33" },
  });
  click("Kod gönder");
}
async function typeCode() {
  fireEvent.change(await screen.findByLabelText("SMS kodu"), {
    target: { value: "123456" },
  });
  click("Randevuyu al");
}

test("books from start to finish and shows who was assigned", async () => {
  confirm.mockResolvedValue({ ok: true, startsAt: TEN, staffId: "iki" });
  await reachDetails();
  fillAndAskForCode();
  await typeCode();

  await screen.findByRole("heading", { name: "Randevunuz alındı" });
  const request = {
    salonSlug: "deneme-berber",
    serviceId: "sac",
    staffId: null,
    startsAt: TEN,
    customerName: "Ayşe Deneme",
    phone: "0500 111 22 33",
  };
  expect(ask).toHaveBeenCalledExactlyOnceWith(request);
  expect(confirm).toHaveBeenCalledExactlyOnceWith(request, "123456");

  expect(screen.getByText("Usta İki")).toBeDefined();
  expect(screen.getByText("30 dakika, 300 TL")).toBeDefined();
  expect(screen.getByText("1 Mart Pazartesi, 10:00")).toBeDefined();
  expect(screen.queryByRole("button", { name: /değiştir/ })).toBeNull();
});

test("the slip sums up the choices and unfolds to change them", async () => {
  await reachDetails();
  const summary = () =>
    screen.getByRole("button", { name: /1 Mart Pazartesi, 10:00.*Değiştir$/ });
  expect(summary().textContent).toMatch(/^Saç, 300 TL.*çalışan fark etmez/);
  expect(summary().getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(summary());
  expect(
    screen
      .getByRole("button", { name: /Kapat$/ })
      .getAttribute("aria-expanded"),
  ).toBe("true");
  click("Çalışan seçimini değiştir");
  await screen.findByRole("heading", { name: "Çalışan seçin" });
  // Folded again, so the new question has the screen.
  expect(screen.queryByRole("button", { name: /Kapat$/ })).toBeNull();
});

test("opens on the first open day; closed days cannot be chosen", async () => {
  click(/^Saç/);
  click(/Fark etmez/);
  await screen.findByRole("button", { name: "10:00" });
  expect(slotCalls()[0].get("date")).toBe("2027-03-01");
  expect(slotCalls()[0].has("staff")).toBe(false);
  const sunday = screen.getByRole("button", { name: "28 Şubat Pazar, kapalı" });
  expect((sunday as HTMLButtonElement).disabled).toBe(true);
});

test("skips the staff step when only one person does the service", async () => {
  click(/^Boya/);
  await screen.findByRole("button", { name: "10:00" });
  expect(screen.getByText("Usta Bir")).toBeDefined();
  expect(slotCalls()[0].get("staff")).toBe("bir");
});

test("a slot taken meanwhile sends the customer back to fresh times", async () => {
  confirm.mockResolvedValue({ ok: false, error: "slot_taken" });
  await reachDetails();
  fetchSlots.mockImplementation(async () =>
    Response.json({ times: ["2027-03-01T08:00:00.000Z"] }),
  );
  fillAndAskForCode();
  await typeCode();
  expect((await screen.findByRole("alert")).textContent).toMatch(
    /artık alınamıyor/,
  );
  fireEvent.click(await screen.findByRole("button", { name: "11:00" }));
  // What they typed is still there.
  expect((screen.getByLabelText("Ad soyad") as HTMLInputElement).value).toBe(
    "Ayşe Deneme",
  );
  // The number is verified already, so no second code is needed.
  ask.mockResolvedValue({ ok: true, startsAt: TEN, staffId: "iki" });
  click("Randevuyu al");
  await screen.findByRole("heading", { name: "Randevunuz alındı" });
});

test("a wrong phone number is explained next to its field", async () => {
  ask.mockResolvedValue({ ok: false, error: "invalid_phone" });
  await reachDetails();
  fillAndAskForCode();
  await waitFor(() =>
    expect(
      screen.getByLabelText("Cep numarası").getAttribute("aria-invalid"),
    ).toBe("true"),
  );
});

test("says so when a day is full and when times cannot load", async () => {
  fetchSlots.mockImplementationOnce(async () => Response.json({ times: [] }));
  click(/^Boya/);
  await screen.findByText(/Bu günde boş saat yok/);
  expect(
    screen.getByRole("button", { name: "2 Mart Salı gününe bak" }),
  ).toBeDefined();
  fetchSlots.mockRejectedValueOnce(new Error("offline"));
  click("2 Mart Salı");
  await screen.findByText(/Saatler yüklenemedi/);
  click("Yeniden dene");
  await screen.findByRole("button", { name: "10:00" });
});

test("back returns to the previous step and keeps what was typed", async () => {
  await reachDetails();
  fireEvent.change(screen.getByLabelText("Ad soyad"), {
    target: { value: "Ayşe" },
  });
  window.history.back();
  await screen.findByRole("heading", { name: "Gün ve saat seçin" });
  window.history.back();
  await screen.findByRole("heading", { name: "Çalışan seçin" });
  window.history.back();
  await screen.findByRole("heading", { name: "Hizmet seçin" });
  window.history.go(3);
  const field = await screen.findByLabelText("Ad soyad");
  expect((field as HTMLInputElement).value).toBe("Ayşe");
});

test("someone picked from the team is kept, with only their services", async () => {
  click("Usta İki ile randevu al");
  const heading = screen.getByRole("heading", { name: "Şimdi hizmet seçin" });
  expect(document.activeElement).toBe(heading);
  expect(screen.queryByRole("button", { name: /^Boya/ })).toBeNull();
  click(/^Saç/);
  await screen.findByRole("button", { name: "10:00" });
  expect(slotCalls().at(-1)?.get("staff")).toBe("iki");
});

test("a wrong code can be retried and a new one asked for", async () => {
  confirm.mockResolvedValue({ ok: false, error: "wrong" });
  await reachDetails();
  fillAndAskForCode();
  await typeCode();
  await screen.findByText(/Kod yanlış/);
  ask.mockResolvedValue({ ok: false, error: "wait" });
  click("Yeni kod iste");
  await screen.findByText(/1 dakika sonra yeni kod/);
  expect(ask).toHaveBeenCalledTimes(2);
  expect(confirm).toHaveBeenCalledTimes(1);

  // A code belongs to one number: after changing it, a new code is needed.
  click("Numarayı değiştir");
  fireEvent.change(await screen.findByLabelText("Cep numarası"), {
    target: { value: "0500 111 22 44" },
  });
  const wentBack = new Promise((done) =>
    window.addEventListener("popstate", done, { once: true }),
  );
  window.history.back();
  await wentBack;
  screen.getByRole("button", { name: "Kod gönder" });
  expect(screen.queryByLabelText("SMS kodu")).toBeNull();
});

test("a returning customer only has to pick a time", async () => {
  const again = { name: /^Geçen seferki gibi/ };
  expect(screen.queryByRole("button", again)).toBeNull();
  confirm.mockResolvedValue({ ok: true, startsAt: TEN, staffId: "iki" });
  await reachDetails();
  fillAndAskForCode();
  await typeCode();
  await screen.findByRole("heading", { name: "Randevunuz alındı" });
  // Nothing about the person stays on the device.
  expect({ ...localStorage }).toEqual({
    "last-booking:deneme-berber": '{"serviceId":"sac","staffId":null}',
  });

  const open = (last: object, shop = salon) => {
    cleanup();
    localStorage.setItem("last-booking:deneme-berber", JSON.stringify(last));
    render(
      <BookingFlow slug="deneme-berber" salon={shop} today="2027-02-28" />,
    );
    return screen.queryByRole("button", again);
  };
  fireEvent.click(open({ serviceId: "sac", staffId: null })!);
  await screen.findByRole("button", { name: "10:00" });
  expect(slotCalls().at(-1)?.has("staff")).toBe(false);

  const withPerson = open({ serviceId: "sac", staffId: "iki" })!;
  expect(withPerson.textContent).toContain("Saç, Usta İki");
  fireEvent.click(withPerson);
  await screen.findByRole("button", { name: "10:00" });
  expect(slotCalls().at(-1)?.get("staff")).toBe("iki");

  // Someone who has left: the service is kept and the person chosen anew.
  fireEvent.click(open({ serviceId: "sac", staffId: "gitti" })!);
  await screen.findByRole("heading", { name: "Çalışan seçin" });
  // A service that is gone, or something unreadable, leaves no shortcut.
  expect(open({ serviceId: "eski", staffId: null })).toBeNull();
  expect(open([1])).toBeNull();
});

test("the receipt is gone when the page is opened again", async () => {
  cleanup();
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <BookingFlow slug="deneme-berber" salon={salon} today="2027-02-28" />
    </Activity>
  );
  const { rerender } = render(page("visible"));
  confirm.mockResolvedValue({
    ok: true,
    staffId: "bir",
    startsAt: TEN,
  } as never);
  await reachDetails();
  fillAndAskForCode();
  await typeCode();
  await screen.findByRole("heading", { name: "Randevunuz alındı" });
  rerender(page("hidden"));
  rerender(page("visible"));
  await screen.findByRole("heading", { name: "Hizmet seçin" });
  expect(screen.queryByText("Randevunuz alındı")).toBeNull();
});

test("the privacy text can be read where the number is asked for", async () => {
  await reachDetails();
  const text = screen.getByText(/6698 sayılı/);
  expect(text.closest("details")?.textContent).toMatch(/Aydınlatma metni/);
  expect(text.closest("form")).not.toBeNull();
  expect(screen.getAllByText(/Deneme Berber/).length).toBeGreaterThan(1);
});
