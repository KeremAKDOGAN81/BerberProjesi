import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from "vitest";
import { notifyAppointment } from "@/lib/notifications";
import { loadSmsReport, setDailySmsLimit } from "@/lib/sms-report";
import {
  sendCountedSms,
  SmsLimitError,
  type SmsKind,
  type SmsPurpose,
} from "@/lib/sms-usage";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  createUserId,
  must,
  visitor,
  type TestSalon,
  type TestUser,
} from "./helpers";

// The limit is the real site's and is only read here. Days far ahead keep
// what is counted apart from the real use.
const FULL = "2031-03-03";
const CODES = "2031-03-04";
const PLAIN = "2031-04-05";
const at = (day: string) => new Date(`${day}T12:00:00+03:00`);

const salonIds: string[] = [];
const userIds: string[] = [];
let salon: TestSalon, siteAdmin: TestUser;
let limit: number;

beforeAll(async () => {
  let ownerId: string, employeeId: string;
  [siteAdmin, ownerId, employeeId] = await Promise.all([
    createUser(userIds),
    createUserId(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, ownerId, employeeId);
  limit = must(
    await admin.from("sms_settings").select("daily_limit").single(),
  ).daily_limit;
});
beforeEach(() => vi.stubEnv("NODE_ENV", "production"));
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  must(
    await admin
      .from("sms_usage")
      .delete()
      .in("day", [FULL, CODES, PLAIN])
      .select(),
  );
  await cleanUp(salonIds, userIds);
});

const fill = async (day: string, kind: SmsKind, sent: number) =>
  must(
    await admin
      .from("sms_usage")
      .insert({ salon_id: salon.id, day, kind, sent })
      .select(),
  );
const counted = async (day: string) =>
  Object.fromEntries(
    must(await admin.from("sms_usage").select("kind, sent").eq("day", day)).map(
      ({ kind, sent }) => [kind, sent],
    ),
  );
/** Whether it went out. */
async function sends(
  day: string,
  kind: SmsKind,
  extra: Partial<SmsPurpose> = {},
  text = "Merhaba",
) {
  const send = vi.fn(async () => {});
  await sendCountedSms(
    admin,
    { salonId: salon.id, kind, now: at(day), ...extra },
    "+905000000000",
    text,
    send,
  ).catch((cause) => {
    if (!(cause instanceof SmsLimitError)) throw cause;
  });
  return send.mock.calls.length === 1;
}

test("counts what goes out, by the parts it is paid as", async () => {
  expect(await sends(PLAIN, "reminder")).toBe(true);
  expect(await sends(PLAIN, "reminder", {}, "a".repeat(161))).toBe(true);
  // Nothing is sent to a number that must not notice, so nothing is counted.
  expect(await sends(PLAIN, "code", { isSilent: true })).toBe(false);
  await expect(
    sendCountedSms(
      admin,
      { salonId: salon.id, kind: "change", now: at(PLAIN) },
      "+905000000000",
      "Merhaba",
      async () => {
        throw new Error("provider is down");
      },
    ),
  ).rejects.toThrow("provider is down");
  expect(await counted(PLAIN)).toEqual({ reminder: 3, change: 0 });
});

test("nothing goes over the day's limit, except the way into the panel", async () => {
  await fill(FULL, "team", limit - 1);
  const together = await Promise.all(
    Array.from({ length: 6 }, () => sends(FULL, "confirmation")),
  );
  expect(together.filter(Boolean)).toHaveLength(1);
  expect(await sends(FULL, "reminder")).toBe(false);
  expect(await sends(FULL, "code")).toBe(false);
  expect(await sends(FULL, "panel_code", { salonId: null })).toBe(true);
  expect(await counted(FULL)).toEqual({
    team: limit - 1,
    confirmation: 1,
    panel_code: 1,
  });
  // The silent answer is the same, or it would tell who has an appointment.
  const silent = sendCountedSms(
    admin,
    { salonId: salon.id, kind: "code", now: at(FULL), isSilent: true },
    "+905000000000",
    "Merhaba",
  );
  await expect(silent).rejects.toThrow(SmsLimitError);
});

test("codes leave half of the limit for appointments", async () => {
  await fill(CODES, "code", Math.floor(limit / 2));
  expect(await sends(CODES, "code")).toBe(false);
  expect(await sends(CODES, "reminder")).toBe(true);
});

test("messages about an appointment are counted for its salon", async () => {
  const startsAt = "2031-04-07T10:00:00+03:00";
  const { id } = must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        service_id: salon.serviceId,
        starts_at: startsAt,
        customer_name: "Ayşe Deneme",
      })
      .select("id")
      .single(),
  );
  must(
    await admin
      .from("appointment_contacts")
      .insert({
        appointment_id: id,
        salon_id: salon.id,
        phone: "+905000000071",
      })
      .select(),
  );
  const before = (await counted(PLAIN)).confirmation ?? 0;
  await notifyAppointment(
    admin,
    { event: "booked", by: "customer", appointment: { id } },
    { now: at(PLAIN), send: async () => {} },
  );
  expect((await counted(PLAIN)).confirmation).toBe(before + 1);
});

test("only a site administrator sees the report and sets the limit", async () => {
  const clients = { session: siteAdmin.client, db: admin };
  expect(await loadSmsReport(clients, "2031-04")).toBeNull();
  const refused = { ok: false, error: "not_allowed" };
  expect(await setDailySmsLimit(clients, limit)).toEqual(refused);
  for (const client of [siteAdmin.client, visitor]) {
    for (const table of ["sms_usage", "sms_settings"]) {
      expect((await client.from(table).select()).error?.code).toBe("42501");
    }
  }

  must(
    await admin.from("site_admins").insert({ user_id: siteAdmin.id }).select(),
  );
  await sends(PLAIN, "panel_code", { salonId: null });
  const report = (await loadSmsReport(clients, "2031-04", at(PLAIN)))!;
  expect(report.salons).toEqual([
    {
      id: salon.id,
      name: "Test Salonu",
      total: expect.any(Number),
      counts: expect.objectContaining({ reminder: 3 }),
    },
  ]);
  expect(report.site).toEqual({ total: 1, counts: { panel_code: 1 } });
  expect(report.total).toBe(report.salons[0].total + 1);
  expect(report.today).toEqual({ sent: report.total, limit });

  for (const wrong of [-1, 1.5, NaN, 100_001]) {
    expect(await setDailySmsLimit(clients, wrong)).toEqual({
      ok: false,
      error: "invalid_sms_limit",
    });
  }
  // The same as it was: the real site goes on using it.
  expect(await setDailySmsLimit(clients, limit)).toEqual({ ok: true });
});
