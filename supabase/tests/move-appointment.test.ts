import { randomInt } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import {
  loadMovable,
  loadMoveTimes,
  moveAppointment,
} from "@/lib/move-appointment";
import type { OwnerClients } from "@/lib/owner-schedule";
import { formatClock } from "@/lib/format";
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

// Both people do the service. Monday 09:00-19:00, break 13:00-14:00, and the
// employee is off on Mondays.
const now = new Date("2030-06-01T09:00:00Z"); // a Saturday
const [SUNDAY, MONDAY, NEXT] = ["2030-06-02", "2030-06-03", "2030-06-10"];
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser, otherOwner: TestUser;
let salon: TestSalon;

const as = (user: Pick<TestUser, "client">): OwnerClients => ({
  session: user.client,
  db: admin,
});
const refused = (error: string) => ({ ok: false, error });
const at = (time: string, date = MONDAY) =>
  new Date(`${date}T${time}:00+03:00`).toISOString();

beforeAll(async () => {
  [owner, employee, otherOwner] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
  ]);
  salon = await createSalon(salonIds, owner.id, employee.id);
  await createSalon(salonIds, otherOwner.id, employee.id);
  must(
    await admin
      .from("staff_services")
      .insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        service_id: salon.serviceId,
      })
      .select(),
  );
});
beforeEach(async () => {
  must(
    await admin.from("appointments").delete().eq("salon_id", salon.id).select(),
  );
});
afterAll(() => cleanUp(salonIds, userIds));

async function appointment(time: string, extra: object = {}) {
  return must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.ownerStaffId,
        service_id: salon.serviceId,
        starts_at: at(time),
        customer_name: "Ayşe Deneme",
        ...extra,
      })
      .select("id")
      .single(),
  ).id as string;
}
const read = async (id: string) => {
  const row = must(
    await admin.from("appointments").select().eq("id", id).single(),
  );
  return {
    staffId: row.staff_id,
    startsAt: new Date(row.starts_at).toISOString(),
    minutes: (Date.parse(row.ends_at) - Date.parse(row.starts_at)) / 60_000,
    price: row.price,
    status: row.status,
    reminded: row.reminded_at !== null,
  };
};
const mine = (time: string, date = MONDAY) => ({
  staffId: salon.ownerStaffId,
  date,
  time,
});

test("a move changes time and person at once and keeps price and length", async () => {
  const id = await appointment("10:00", { reminded_at: now.toISOString() });
  must(
    await admin
      .from("services")
      .update({ price: 999, duration_minutes: 60 })
      .eq("id", salon.serviceId)
      .select(),
  );
  expect(
    await moveAppointment(
      as(owner),
      id,
      { staffId: salon.employeeStaffId, date: NEXT, time: "15:30" },
      now,
    ),
  ).toEqual({
    ok: true,
    from: {
      staffId: salon.ownerStaffId,
      startsAt: expect.stringMatching(/^2030-06-03T07:00:00/),
    },
  });
  expect(await read(id)).toEqual({
    staffId: salon.employeeStaffId,
    startsAt: at("15:30", NEXT),
    minutes: 30,
    price: 300,
    status: "booked",
    // The old reminder was for the old day.
    reminded: false,
  });
  must(
    await admin
      .from("services")
      .update({ price: 300, duration_minutes: 30 })
      .eq("id", salon.serviceId)
      .select(),
  );
});

test("a taken or blocked time is refused and nothing changes", async () => {
  const id = await appointment("10:00");
  await appointment("11:00");
  must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.ownerStaffId,
        kind: "block",
        starts_at: at("12:00"),
        ends_at: at("13:00"),
      })
      .select(),
  );
  for (const time of ["10:45", "11:00", "12:30"]) {
    expect(await moveAppointment(as(owner), id, mine(time), now), time).toEqual(
      refused("conflict"),
    );
  }
  expect((await read(id)).startsAt).toBe(at("10:00"));
  // Its own hours do not stand in its way.
  expect(
    await moveAppointment(as(owner), id, mine("10:15"), now),
  ).toMatchObject({ ok: true });
});

test("of two moves to one hour at the same moment only one succeeds", async () => {
  const ids = await Promise.all(
    ["09:00", "10:00", "11:00", "12:00"].map((time) => appointment(time)),
  );
  const results = await Promise.all(
    ids.map((id) => moveAppointment(as(owner), id, mine("16:00"), now)),
  );
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results.filter((r) => !r.ok && r.error === "conflict")).toHaveLength(
    3,
  );
});

test("only the salon's owner may move, and only what is still booked", async () => {
  const id = await appointment("10:00");
  for (const session of [employee.client, visitor]) {
    expect(
      await moveAppointment({ session, db: admin }, id, mine("11:00"), now),
    ).toEqual(refused("not_allowed"));
  }
  expect(await moveAppointment(as(otherOwner), id, mine("11:00"), now)).toEqual(
    refused("changed"),
  );
  expect((await read(id)).startsAt).toBe(at("10:00"));

  const gone = await appointment("14:00", { status: "cancelled" });
  expect(await moveAppointment(as(owner), gone, mine("15:00"), now)).toEqual(
    refused("changed"),
  );
});

test("refuses bad times and people who cannot take it", async () => {
  const id = await appointment("10:00");
  const move = (to: object) =>
    moveAppointment(as(owner), id, { ...mine("11:00"), ...to }, now);
  expect(await move({ date: "2030-05-31" })).toEqual(refused("invalid_date"));
  expect(await move({ time: "" })).toEqual(refused("invalid_time"));
  expect(await move({ staffId: "x" })).toEqual(refused("invalid_request"));

  const stranger = must(
    await admin
      .from("staff")
      .insert({ salon_id: salon.id, name: "Yeni", role: "employee" })
      .select("id")
      .single(),
  ).id;
  expect(await move({ staffId: stranger })).toEqual(refused("not_offered"));
});

test("moved to tomorrow, the customer needs no reminder on top", async () => {
  const id = await appointment("10:00");
  await moveAppointment(as(owner), id, mine("10:00", SUNDAY), now);
  expect((await read(id)).reminded).toBe(true);
  await moveAppointment(as(owner), id, mine("10:00", NEXT), now);
  expect((await read(id)).reminded).toBe(false);
});

test("the form shows who can take it and when they are free", async () => {
  const id = await appointment("10:00");
  await appointment("11:00");
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  must(
    await admin
      .from("appointment_contacts")
      .insert({ appointment_id: id, salon_id: salon.id, phone })
      .select(),
  );
  const movable = await loadMovable(owner.client, salon.id, id);
  expect(movable).toMatchObject({
    customerName: "Ayşe Deneme",
    serviceName: "Saç",
    hasPhone: true,
    staff: [{ name: "Çalışan" }, { name: "Sahip" }],
  });
  expect(JSON.stringify(movable)).not.toContain(phone);

  const free = async (user: Pick<TestUser, "client">, staffId: string) =>
    (await loadMoveTimes(as(user), id, { staffId, date: MONDAY }, now)).map(
      formatClock,
    );
  const times = await free(owner, salon.ownerStaffId);
  expect(times).toContain("10:00");
  expect(times).toContain("10:30");
  expect(times).not.toContain("11:00");
  expect(times).not.toContain("13:00");
  expect(await free(owner, salon.employeeStaffId)).toEqual([]);
  for (const user of [employee, otherOwner, { client: visitor }]) {
    expect(await free(user, salon.ownerStaffId)).toEqual([]);
  }
});
