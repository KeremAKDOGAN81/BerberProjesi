import { randomInt } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import {
  notifyAppointment,
  setOwnerSms,
  type AppointmentNews,
} from "@/lib/notifications";
import { givePanelAccess } from "@/lib/panel-account";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  must,
  visitor,
  type TestSalon,
  type TestUser,
} from "./helpers";

const now = new Date("2030-06-01T09:00:00Z");
const TEN = "2030-06-03T07:00:00.000Z"; // Monday 10:00 in Istanbul
const salonIds: string[] = [];
const userIds: string[] = [];
const newPhone = () =>
  `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
const [ownerPhone, employeePhone, colleaguePhone, customerPhone] = [
  newPhone(),
  newPhone(),
  newPhone(),
  newPhone(),
];
let owner: TestUser, employee: TestUser;
let salon: TestSalon;

beforeAll(async () => {
  [owner, employee] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
  ]);
  must(
    await admin
      .from("panel_accounts")
      .insert([
        { user_id: owner.id, phone: ownerPhone },
        { user_id: employee.id, phone: employeePhone },
      ])
      .select(),
  );
  salon = await createSalon(salonIds, owner.id, employee.id);
  const colleague = must(
    await admin
      .from("staff")
      .insert({ salon_id: salon.id, name: "Diğer", role: "employee" })
      .select("id")
      .single(),
  );
  userIds.push(
    await givePanelAccess(admin, colleaguePhone, { staffId: colleague.id }),
  );
});
beforeEach(async () => {
  must(
    await admin
      .from("salons")
      .update({ owner_sms: true, confirmation_sms: true })
      .eq("id", salon.id)
      .select(),
  );
  must(
    await admin.from("appointments").delete().eq("salon_id", salon.id).select(),
  );
});
afterAll(() => cleanUp(salonIds, userIds));

async function appointment(staffId: string, extra: object = {}) {
  const { id } = must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: staffId,
        service_id: salon.serviceId,
        starts_at: TEN,
        customer_name: "Ayşe Deneme",
        ...extra,
      })
      .select("id")
      .single(),
  );
  must(
    await admin
      .from("appointment_contacts")
      .insert({ appointment_id: id, salon_id: salon.id, phone: customerPhone })
      .select(),
  );
  return id as string;
}
/** Everything that was sent, by phone number. */
async function sent(news: AppointmentNews, time = now) {
  const messages: Record<string, string> = {};
  await notifyAppointment(admin, news, {
    now: time,
    send: async (phone, text) => {
      expect(messages[phone]).toBeUndefined();
      messages[phone] = text;
    },
  });
  return messages;
}

test("a new booking reaches its own employee, the owner and the customer", async () => {
  await appointment(salon.employeeStaffId);
  const news = {
    event: "booked",
    by: "customer",
    appointment: { staffId: salon.employeeStaffId, startsAt: TEN },
  } as const;
  expect(await sent(news)).toEqual({
    [employeePhone]:
      "Yeni randevu: 3 Haziran Pazartesi 10:00, Saç, Ayşe Deneme",
    [ownerPhone]:
      "Yeni randevu: 3 Haziran Pazartesi 10:00, Saç, Ayşe Deneme, çalışan Çalışan",
    [customerPhone]: expect.stringMatching(
      /^Test Salonu: 3 Haziran Pazartesi 10:00 randevunuz alındı\./,
    ),
  });
});

test("employees hear nothing about someone else's appointment", async () => {
  const id = await appointment(salon.ownerStaffId, { status: "cancelled" });
  const messages = await sent({
    event: "cancelled",
    by: "customer",
    appointment: { id },
  });
  expect(Object.keys(messages)).toEqual([ownerPhone]);
  expect(messages[ownerPhone]).toMatch(/^Randevu iptal edildi: 3 Haziran/);
});

test("the owner's switch stops only the owner's messages", async () => {
  const change = (user: TestUser["client"], on: boolean) =>
    setOwnerSms({ session: user, db: admin }, on);
  for (const stranger of [employee.client, visitor]) {
    expect(await change(stranger, false)).toEqual({
      ok: false,
      error: "not_allowed",
    });
  }
  const id = await appointment(salon.employeeStaffId);
  const news = {
    event: "booked",
    by: "customer",
    appointment: { id },
  } as const;
  const phones = async () => Object.keys(await sent(news)).sort();
  const everyone = [employeePhone, ownerPhone, customerPhone].sort();
  expect(await phones()).toEqual(everyone);
  expect(await change(owner.client, false)).toEqual({ ok: true });
  expect(await phones()).toEqual([employeePhone, customerPhone].sort());
  expect(await change(owner.client, true)).toEqual({ ok: true });
  expect(await phones()).toEqual(everyone);
});

test("a customer the owner writes down is told too, unless switched off", async () => {
  const id = await appointment(salon.employeeStaffId);
  const news = { event: "booked", by: "owner", appointment: { id } } as const;
  expect(Object.keys(await sent(news)).sort()).toEqual(
    [employeePhone, customerPhone].sort(),
  );
  must(
    await admin
      .from("salons")
      .update({ confirmation_sms: false })
      .eq("id", salon.id)
      .select(),
  );
  expect(Object.keys(await sent(news))).toEqual([employeePhone]);
});

test("when the salon cancels, the customer and the employee are told", async () => {
  const id = await appointment(salon.employeeStaffId, { status: "cancelled" });
  const messages = await sent({
    event: "cancelled",
    by: "owner",
    appointment: { id },
  });
  expect(Object.keys(messages).sort()).toEqual(
    [employeePhone, customerPhone].sort(),
  );
  expect(messages[customerPhone]).toBe(
    "Test Salonu: 3 Haziran Pazartesi 10:00 randevunuz salon tarafından iptal edildi.",
  );
});

test("past appointments and blocked hours stay silent", async () => {
  const id = await appointment(salon.employeeStaffId, { status: "cancelled" });
  const news = {
    event: "cancelled",
    by: "owner",
    appointment: { id },
  } as const;
  expect(await sent(news, new Date(TEN))).toEqual({});
  // Still booked is not cancelled.
  expect(await sent({ ...news, event: "booked" })).toEqual({});

  const block = must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        kind: "block",
        status: "cancelled",
        starts_at: TEN,
        ends_at: "2030-06-03T08:00:00Z",
      })
      .select("id")
      .single(),
  );
  expect(await sent({ ...news, appointment: { id: block.id } })).toEqual({});
});

test("a failing SMS neither throws nor stops the others", async () => {
  const id = await appointment(salon.employeeStaffId);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const tried: string[] = [];
  await notifyAppointment(
    admin,
    { event: "booked", by: "customer", appointment: { id } },
    {
      now,
      send: async (phone) => {
        tried.push(phone);
        throw new Error(`rejected ${phone}`);
      },
    },
  );
  expect(tried).toHaveLength(3);
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/\+90/);
  log.mockRestore();
});

test("a move tells the customer the new time, not that it was cancelled", async () => {
  const id = await appointment(salon.employeeStaffId);
  const news = {
    event: "moved",
    by: "owner",
    appointment: { id },
    from: { staffId: salon.employeeStaffId, startsAt: "2030-06-02T08:00:00Z" },
  } as const;
  const messages = await sent(news);
  expect(Object.keys(messages).sort()).toEqual(
    [employeePhone, customerPhone].sort(),
  );
  expect(messages[employeePhone]).toBe(
    "Randevu saati değişti: 3 Haziran Pazartesi 10:00, Saç, Ayşe Deneme, eski saati 2 Haziran Pazar 11:00",
  );
  expect(messages[customerPhone]).toMatch(
    /^Test Salonu: 2 Haziran 11:00 randevunuzun yeni saati: 3 Haziran Pazartesi 10:00\./,
  );
  // Saved without a change.
  expect(
    await sent({ ...news, from: { ...news.from, startsAt: TEN } }),
  ).toEqual({});
});

test("handed to a colleague, both employees and the customer are told", async () => {
  const id = await appointment(salon.employeeStaffId);
  const { id: colleagueId } = must(
    await admin
      .from("staff")
      .select("id")
      .eq("salon_id", salon.id)
      .eq("name", "Diğer")
      .single(),
  );
  expect(
    await sent({
      event: "moved",
      by: "owner",
      appointment: { id },
      from: { staffId: colleagueId, startsAt: TEN },
    }),
  ).toEqual({
    [employeePhone]:
      "Yeni randevu: 3 Haziran Pazartesi 10:00, Saç, Ayşe Deneme",
    [colleaguePhone]:
      "Randevu başka çalışana geçti: 3 Haziran Pazartesi 10:00, Saç, Ayşe Deneme, çalışan Çalışan",
    [customerPhone]:
      "Test Salonu: 3 Haziran Pazartesi 10:00 randevunuzun yeni çalışanı: Çalışan.",
  });
});
