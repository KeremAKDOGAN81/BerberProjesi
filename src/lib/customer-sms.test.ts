import { afterEach, expect, test, vi } from "vitest";
import {
  cancelledText,
  confirmationText,
  movedText,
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

test("a moved appointment is named by its old time", () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "ornek.app");
  const later = "2030-06-04T11:30:00.000Z";
  expect(movedText(salon, startsAt, { startsAt: later })).toBe(
    "Akdoğan Berber: 3 Haziran 10:00 randevunuzun yeni saati: 4 Haziran Salı 14:30. İptal için: https://ornek.app/akdogan-berber/randevum",
  );
  expect(
    movedText(salon, startsAt, { startsAt: later, staffName: "Usta Ali" }),
  ).toBe(
    "Akdoğan Berber: 3 Haziran 10:00 randevunuzun yeni saati: 4 Haziran Salı 14:30, çalışan Usta Ali.",
  );
  expect(movedText(salon, startsAt, { startsAt, staffName: "Usta Ali" })).toBe(
    "Akdoğan Berber: 3 Haziran Pazartesi 10:00 randevunuzun yeni çalışanı: Usta Ali.",
  );
});

test("a long salon name is cut before the message becomes two SMS", () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "berber-projesi.vercel.app");
  const long = {
    name: "Çok Uzun Adlı ".repeat(7).trim(),
    slug: "cok-uzun-adli",
  };
  const day = "2030-09-25T07:00:00.000Z"; // a Çarşamba in Eylül
  const to = { startsAt: "2030-09-28T07:00:00.000Z" };
  const staffName = "Abdurrahman Çelikkanat Oğlu";
  for (const text of [
    confirmationText(long, day),
    reminderText(long, day),
    cancelledText(long, day),
    movedText(long, day, to),
    movedText(long, day, { ...to, staffName }),
    movedText(long, day, { startsAt: day, staffName }),
  ]) {
    const sms = toSmsText(text);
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
