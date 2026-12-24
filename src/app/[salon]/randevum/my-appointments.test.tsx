import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  expect,
  test,
  vi,
  type MockInstance,
} from "vitest";
import { confirmList, requestList, submitCancel } from "./actions";
import { MyAppointments } from "./my-appointments";

vi.mock("./actions", () => ({
  requestList: vi.fn(),
  confirmList: vi.fn(),
  submitCancel: vi.fn(),
}));
const request = vi.mocked(requestList);
const confirm = vi.mocked(confirmList);
const cancel = vi.mocked(submitCancel);
let problems: MockInstance<typeof console.error>;

const appointment = (id: string, startsAt: string) => ({
  id,
  startsAt,
  durationMinutes: 30,
  price: 300,
  serviceName: "Saç",
  staffName: "Usta Bir",
});
const first = appointment("a", "2027-03-01T07:00:00.000Z"); // 10:00 in Istanbul
const second = appointment("b", "2027-03-02T08:00:00.000Z");

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
  // Browsers have this and React's transitions use it; jsdom lacks it.
  vi.stubGlobal("CSS", { escape: (name: string) => name });
  request.mockReset().mockResolvedValue({ ok: false, error: "code_sent" });
  confirm
    .mockReset()
    .mockResolvedValue({ ok: true, appointments: [first, second] });
  cancel.mockReset();
  problems = vi.spyOn(console, "error");
  render(
    <MyAppointments slug="deneme-berber" salonName="Deneme Berber" canBook />,
  );
});
afterEach(() => {
  expect(problems).not.toHaveBeenCalled();
  problems.mockRestore();
  cleanup();
});

async function openList() {
  type("Cep numarası", "0500 111 22 33");
  click("Kod gönder");
  await screen.findByLabelText("SMS kodu");
  type("SMS kodu", "123456");
  click("Randevumu göster");
  await screen.findByRole("heading", { name: "Randevularınız" });
}

test("cancels only after a second question", async () => {
  cancel.mockResolvedValue({ ok: true, appointments: [second] });
  await openList();
  expect(confirm).toHaveBeenCalledWith(
    "deneme-berber",
    "0500 111 22 33",
    "123456",
  );
  click(/1 Mart.*10:00 randevusunu iptal et/);
  click("Vazgeç");
  expect(cancel).not.toHaveBeenCalled();

  click(/1 Mart.*10:00 randevusunu iptal et/);
  click("Evet, iptal et");
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toMatch(/iptal edildi/),
  );
  expect(cancel).toHaveBeenCalledExactlyOnceWith(
    "deneme-berber",
    "0500 111 22 33",
    "a",
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

test("asks for the number again once the verification has run out", async () => {
  cancel.mockResolvedValue({ ok: false, error: "expired" });
  await openList();
  click(/2 Mart/);
  click("Evet, iptal et");
  await screen.findByRole("heading", { name: "Randevunuzu görün" });
  expect(screen.getByRole("alert").textContent).toMatch(/yeniden doğrulayın/);
});

test("says so when the salon changed the appointment meanwhile", async () => {
  cancel.mockResolvedValue({ ok: false, error: "changed", appointments: [] });
  await openList();
  click(/1 Mart/);
  click("Evet, iptal et");
  expect((await screen.findByRole("alert")).textContent).toMatch(
    /artık iptal edilemiyor/,
  );
  expect(screen.getByRole("link", { name: "Yeni randevu al" })).toBeTruthy();
});
