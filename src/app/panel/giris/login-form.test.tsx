import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { requestLoginCode, submitLoginCode } from "../actions";
import { LoginForm } from "./login-form";

vi.mock("../actions", () => ({
  requestLoginCode: vi.fn(),
  submitLoginCode: vi.fn(),
}));
const request = vi.mocked(requestLoginCode);
const submit = vi.mocked(submitLoginCode);

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  // Browsers have this and React's transitions use it; jsdom lacks it.
  vi.stubGlobal("CSS", { escape: (name: string) => name });
  request.mockReset().mockResolvedValue({ ok: true });
  submit.mockReset();
  render(<LoginForm />);
});
afterEach(cleanup);

test("asks for a phone number, then for the code", async () => {
  submit.mockResolvedValue({ ok: false, error: "wrong" });
  type("Cep numaranız", "05000000011");
  click("Kod gönder");
  await screen.findByLabelText("SMS kodu");
  type("SMS kodu", "123456");
  click("Giriş yap");
  expect((await screen.findByRole("alert")).textContent).toMatch(/Kod yanlış/);
  expect(submit).toHaveBeenCalledExactlyOnceWith("05000000011", "123456");
});

test("stays on the phone step when the number is invalid", async () => {
  request.mockResolvedValue({ ok: false, error: "invalid_phone" });
  click("Kod gönder");
  await screen.findByRole("alert");
  expect(screen.queryByLabelText("SMS kodu")).toBeNull();
});

test("a code asked for a moment ago can still be entered", async () => {
  request.mockResolvedValue({ ok: false, error: "wait" });
  type("Cep numaranız", "05000000011");
  click("Kod gönder");
  await screen.findByLabelText("SMS kodu");
  expect(screen.getByRole("alert").textContent).toMatch(/1 dakika/);
});
