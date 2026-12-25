import { afterEach, expect, test, vi } from "vitest";
import { sendSms, toSmsText } from "./sms";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("development writes the message to the server log", async () => {
  vi.stubEnv("SMS_PROVIDER", "");
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  await sendSms("+905000000000", "Merhaba");
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "[sahte SMS] +905000000000: Merhaba",
  );
});

test("production refuses to pretend unless told to", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SMS_PROVIDER", "");
  await expect(sendSms("+905000000000", "Merhaba")).rejects.toThrow();
  vi.stubEnv("SMS_PROVIDER", "yazim-hatasi");
  await expect(sendSms("+905000000000", "Merhaba")).rejects.toThrow();
});

test("messages leave in plain letters, so each fits one cheap SMS", async () => {
  expect(toSmsText("İğne, ÇAĞRI, şöför ünlü; kâğıt 10:00’da…")).toBe(
    "Igne, CAGRI, sofor unlu; kagit 10:00'da.",
  );
  const log = vi.spyOn(console, "info").mockImplementation(() => {});
  await sendSms("+905000000000", "Onay kodunuz: 123456. 5 dakika geçerli");
  expect(log).toHaveBeenCalledExactlyOnceWith(
    "[sahte SMS] +905000000000: Onay kodunuz: 123456. 5 dakika gecerli",
  );
});
