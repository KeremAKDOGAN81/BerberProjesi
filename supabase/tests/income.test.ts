import { afterAll, beforeAll, expect, test } from "vitest";
import { loadIncome } from "@/lib/income";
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

const MONTH = "2030-06";
const now = new Date("2030-06-20T09:00:00Z");
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser;
let salon: TestSalon;
let beardId: string;

const load = (filter = {}, month = MONTH, user = owner) =>
  loadIncome({ session: user.client, db: admin }, month, filter, now);

async function book(
  startsAt: string,
  extra: Record<string, unknown> = {},
  at: TestSalon = salon,
) {
  must(
    await admin
      .from("appointments")
      .insert({
        salon_id: at.id,
        staff_id: at.ownerStaffId,
        service_id: at.serviceId,
        customer_name: "Ayşe Deneme",
        starts_at: startsAt,
        ...extra,
      })
      .select("id"),
  );
}

beforeAll(async () => {
  let otherIds: string[];
  [owner, employee, otherIds] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    Promise.all([createUserId(userIds), createUserId(userIds)]),
  ]);
  const [mine, other] = await Promise.all([
    createSalon(salonIds, owner.id, employee.id),
    createSalon(salonIds, otherIds[0], otherIds[1]),
  ]);
  salon = mine;
  beardId = must(
    await admin
      .from("services")
      .insert({
        salon_id: salon.id,
        name: "Sakal",
        duration_minutes: 30,
        price: 150.1,
      })
      .select("id")
      .single(),
  ).id;

  const beard = { service_id: beardId };
  const byEmployee = { staff_id: salon.employeeStaffId };
  await Promise.all([
    // Counted: 300 + 300 + 150.10 + 150.10
    book("2030-06-01T00:00:00+03:00"), // still May in UTC
    book("2030-06-10T10:00:00+03:00", byEmployee),
    book("2030-06-10T11:00:00+03:00", beard),
    book("2030-06-11T11:00:00+03:00", { ...beard, ...byEmployee }),
    // Not counted
    book("2030-06-10T12:00:00+03:00", { status: "cancelled" }),
    book("2030-06-10T13:00:00+03:00", { status: "no_show" }),
    book("2030-06-10T14:00:00+03:00", {
      kind: "block",
      service_id: null,
      customer_name: null,
      ends_at: "2030-06-10T15:00:00+03:00",
    }),
    book("2030-06-25T10:00:00+03:00"), // not here yet
    book("2030-05-31T23:00:00+03:00"),
    book("2030-07-01T00:00:00+03:00"),
    book("2030-06-10T10:00:00+03:00", {}, other),
  ]);
  // A new price must not touch what was already booked.
  must(
    await admin
      .from("services")
      .update({ price: 999 })
      .eq("salon_id", salon.id)
      .select(),
  );
});
afterAll(() => cleanUp(salonIds, userIds));

test("cancelled, missed and upcoming appointments are not income", async () => {
  expect(await load()).toMatchObject({
    total: 900.2,
    visits: 4,
    upcoming: 1,
    byService: [
      { name: "Saç", visits: 2, income: 600 },
      { name: "Sakal", visits: 2, income: 300.2 },
    ],
    byStaff: [
      { name: "Çalışan", visits: 2, income: 450.1 },
      { name: "Sahip", visits: 2, income: 450.1 },
    ],
  });
});

test("marking a customer as missed takes the amount out", async () => {
  const mark = async (from: string, to: string) =>
    must(
      await admin
        .from("appointments")
        .update({ status: to })
        .eq("salon_id", salon.id)
        .eq("starts_at", "2030-06-10T10:00:00+03:00")
        .eq("status", from)
        .select("id"),
    );
  expect(await mark("booked", "no_show")).toHaveLength(1);
  expect((await load())?.total).toBe(600.2);
  await mark("no_show", "booked");
  expect((await load())?.total).toBe(900.2);
});

test("filters by service, by staff and by both", async () => {
  expect(await load({ serviceId: beardId })).toMatchObject({
    total: 300.2,
    visits: 2,
    upcoming: 0,
  });
  const staffId = salon.employeeStaffId;
  expect(await load({ staffId })).toMatchObject({ total: 450.1, visits: 2 });
  const both = await load({ staffId, serviceId: beardId });
  expect(both).toMatchObject({ total: 150.1, visits: 1 });
  // The lists still offer everything, so the owner can switch.
  expect(both?.services.map((s) => s.name)).toEqual(["Saç", "Sakal"]);
  expect(both?.staff.map((s) => s.name)).toEqual(["Çalışan", "Sahip"]);
});

test("months follow Istanbul time", async () => {
  expect(await load({}, "2030-05")).toMatchObject({ total: 300, visits: 1 });
  expect(await load({}, "2030-07")).toMatchObject({ total: 0, upcoming: 1 });
});

test("only the owner sees income", async () => {
  expect(await load({}, MONTH, employee)).toBeNull();
  const args = {
    p_salon_id: salon.id,
    p_from: "2030-06-01T00:00:00Z",
    p_to: "2030-07-01T00:00:00Z",
    p_now: now.toISOString(),
  };
  for (const client of [owner.client, employee.client, visitor]) {
    const { data, error } = await client.rpc("appointment_income", args);
    expect(data).toBeNull();
    expect(error?.code).toBe("42501");
  }
});
