import { randomInt } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { sendReminders } from "@/lib/reminders";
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

// A day no other test uses: reminders go out for every salon at once.
const now = new Date("2033-03-08T15:00:00Z"); // Tuesday 18:00 in Istanbul
const TOMORROW_TEN = "2033-03-09T07:00:00.000Z";
const YESTERDAY = "2033-03-07T09:00:00.000Z";
const salonIds: string[] = [];
const userIds: string[] = [];
const newPhone = () =>
  `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
let owner: TestUser;
let salon: TestSalon;

beforeAll(async () => {
  const [user, employeeId] = await Promise.all([
    createUser(userIds),
    createUserId(userIds),
  ]);
  owner = user;
  salon = await createSalon(salonIds, owner.id, employeeId);
});
beforeEach(async () => {
  await setSalon({ reminder_sms: true, subscription_active: true });
  must(
    await admin.from("appointments").delete().eq("salon_id", salon.id).select(),
  );
});
afterAll(() => cleanUp(salonIds, userIds));

const setSalon = async (values: object) =>
  must(
    await admin.from("salons").update(values).eq("id", salon.id).select("id"),
  );

/** One entry in the calendar; returns its id. */
const entry = async (extra: object) =>
  must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        starts_at: TOMORROW_TEN,
        created_at: YESTERDAY,
        ...extra,
      })
      .select("id")
      .single(),
  ).id as string;

/** One booked appointment; returns the customer's number. */
async function appointment(startsAt = TOMORROW_TEN, extra: object = {}) {
  const phone = newPhone();
  const id = await entry({
    service_id: salon.serviceId,
    customer_name: "Ayşe Deneme",
    starts_at: startsAt,
    ...extra,
  });
  must(
    await admin
      .from("appointment_contacts")
      .insert({ appointment_id: id, salon_id: salon.id, phone })
      .select(),
  );
  return phone;
}
async function run(time = now) {
  const texts: string[] = [];
  const phones: string[] = [];
  const result = await sendReminders(admin, {
    now: time,
    send: async (phone, text) => {
      phones.push(phone);
      texts.push(text);
    },
  });
  return { texts, phones: phones.sort(), result };
}

test("tomorrow's customers hear once, however often it runs", async () => {
  const phones = [
    await appointment("2033-03-08T21:00:00.000Z"), // 00:00 tomorrow
    await appointment(),
    await appointment("2033-03-09T20:30:00.000Z"), // 23:30 tomorrow
  ].sort();
  await appointment("2033-03-08T17:00:00.000Z"); // tonight
  await appointment("2033-03-09T21:00:00.000Z"); // the day after tomorrow

  const first = await run();
  expect(first.phones).toEqual(phones);
  expect(first.result).toEqual({ sent: 3, failed: 0 });
  expect(first.texts).toContainEqual(
    expect.stringMatching(
      /^Test Salonu: Yarın \(9 Mart\) saat 10:00 randevunuz var\./,
    ),
  );
  expect((await run()).phones).toEqual([]);
});

test("runs at the same moment do not write to anyone twice", async () => {
  const phones = await Promise.all(
    ["07", "08", "09", "10", "11", "12"].map((hour) =>
      appointment(`2033-03-09T${hour}:00:00.000Z`),
    ),
  );
  const runs = await Promise.all([run(), run(), run()]);
  expect(runs.flatMap((r) => r.phones).sort()).toEqual(phones.sort());
});

test("stays silent where a message would be wrong or wasted", async () => {
  await appointment(TOMORROW_TEN, { status: "cancelled" });
  // Booked today: they have just heard.
  await appointment(TOMORROW_TEN, { created_at: "2033-03-08T06:00:00.000Z" });
  // Written down without a number.
  await entry({
    staff_id: salon.ownerStaffId,
    service_id: salon.serviceId,
    customer_name: "Numarasız",
  });
  await entry({
    staff_id: salon.ownerStaffId,
    kind: "block",
    starts_at: "2033-03-09T09:00:00.000Z",
    ends_at: "2033-03-09T10:00:00.000Z",
  });
  expect((await run()).phones).toEqual([]);
});

test("a salon without reminders or subscription sends none", async () => {
  const phone = await appointment();
  await setSalon({ reminder_sms: false });
  expect((await run()).phones).toEqual([]);
  await setSalon({ reminder_sms: true, subscription_active: false });
  expect((await run()).phones).toEqual([]);
  await setSalon({ subscription_active: true });
  expect((await run()).phones).toEqual([phone]);
});

test("a message that failed is tried again on the next run", async () => {
  await appointment();
  const bad = await appointment("2033-03-09T08:00:00.000Z");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const result = await sendReminders(admin, {
    now,
    send: async (phone) => {
      if (phone === bad) throw new Error(`rejected ${phone}`);
    },
  });
  expect(result).toEqual({ sent: 1, failed: 1 });
  expect(log).toHaveBeenCalled();
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/\+90/);
  log.mockRestore();
  expect((await run()).phones).toEqual([bad]);
});

test("only the server may fetch the list of numbers", async () => {
  await appointment();
  for (const client of [visitor, owner.client]) {
    const { data, error } = await client.rpc("claim_reminders", {
      p_from: "2033-03-08T21:00:00Z",
      p_to: "2033-03-09T21:00:00Z",
      p_booked_before: "2033-03-07T21:00:00Z",
    });
    expect(error).not.toBeNull();
    expect(data).toBeNull();
  }
  expect((await run()).phones).toHaveLength(1);
});
