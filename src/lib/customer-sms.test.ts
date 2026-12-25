import { afterEach, expect, test, vi } from "vitest";
import {
  cancelledText,
  confirmationText,
  reminderText,
  siteUrl,
} from "./customer-sms";
import { toSmsText } from "./sms";

const salon = { name: "Akdoğan Berber", slug: "akdogan-berber" };
const startsAt = "2030-06-03T07:00:00.000Z"; // Monday 10:00 in Istanbul

afterEach(() => vi.unstubAllEnvs());

test("the customer reads which salon, when, and where to cancel", () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "ornek.app");
  expect(confirmationText(salon, startsAt)).toBe(
    "Akdoğan Berber: 3 Haziran Pazartesi 10:00 randevunuz alındı. İptal için: https://ornek.app/akdogan-berber/randevum",
  );
  expect(reminderText(salon, startsAt)).toBe(
    "Akdoğan Berber: Yarın (3 Haziran) saat 10:00 randevunuz var. Gelemezseniz iptal edin: https://ornek.app/akdogan-berber/randevum",
  );
  expect(cancelledText(salon, startsAt)).toBe(
    "Akdoğan Berber: 3 Haziran Pazartesi 10:00 randevunuz salon tarafından iptal edildi.",
  );
});

test("a long salon name is cut before the message becomes two SMS", () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "berber-projesi.vercel.app");
  const long = {
    name: "Çok Uzun Adlı ".repeat(7).trim(),
    slug: "cok-uzun-adli",
  };
  for (const text of [confirmationText, reminderText, cancelledText]) {
    const sms = toSmsText(text(long, "2030-09-25T07:00:00.000Z"));
    expect(sms.length).toBeLessThanOrEqual(160);
    expect(sms).toMatch(/^Cok Uzun Adli/);
  }
});

test("without a known address the message has no link", () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  expect(siteUrl()).toBeNull();
  expect(reminderText(salon, startsAt)).toBe(
    "Akdoğan Berber: Yarın (3 Haziran) saat 10:00 randevunuz var.",
  );
});
