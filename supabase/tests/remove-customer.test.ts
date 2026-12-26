import { afterAll, beforeAll, expect, test } from "vitest";
import { removeCustomer, searchCustomers } from "@/lib/customers";
import { loadIncome } from "@/lib/income";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  createUserId,
  must,
  type TestSalon,
  type TestUser,
} from "./helpers";

const now = new Date("2030-06-20T12:00:00+03:00");
const phone = "+905000000074";
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser;
let salon: TestSalon, otherSalon: TestSalon;

const add = async (
  { id: salon_id, ownerStaffId, serviceId }: TestSalon,
  day: number,
  customer_name: string,
  number: string | null,
  status = "booked",
) => {
  const { id } = must(
    await admin
      .from("appointments")
      .insert({
        salon_id,
        staff_id: ownerStaffId,
        service_id: serviceId,
        starts_at: `2030-06-${day}T10:00:00+03:00`,
        customer_name,
        status,
      })
      .select("id")
      .single(),
  );
  if (number) {
    must(
      await admin
        .from("appointment_contacts")
        .insert({ appointment_id: id, salon_id, phone: number })
        .select(),
    );
  }
  return id as string;
};
const read = async (id: string) =>
  must(
    await admin
      .from("appointments")
      .select("customer_name, status, price, appointment_contacts(phone)")
      .eq("id", id)
      .single(),
  );
const remove = (id: string, who = owner) =>
  removeCustomer({ session: who.client, db: admin }, id, now);
const income = async () => {
  const { total, visits } = (await loadIncome(
    { session: owner.client, db: admin },
    "2030-06",
    {},
    now,
  ))!;
  return { total, visits };
};
const refused = (error: string) => ({ ok: false, error });

beforeAll(async () => {
  let otherOwner: string;
  [owner, employee, otherOwner] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, owner.id, employee.id);
  otherSalon = await createSalon(salonIds, otherOwner, employee.id);
});
afterAll(() => cleanUp(salonIds, userIds));

test("name and number go from every record, the income stays", async () => {
  const [visit, childsVisit, cancelled, someoneElse, elsewhere] =
    await Promise.all([
      add(salon, 10, "Ayşe Deneme", phone),
      add(salon, 11, "Can Deneme", phone, "no_show"),
      add(salon, 25, "Ayşe Deneme", phone, "cancelled"),
      add(salon, 12, "Ayşe Deneme", "+905000000075"),
      add(otherSalon, 10, "Ayşe Deneme", phone),
    ]);
  const before = await income();
  expect(before.visits).toBe(2);

  // Neither an employee nor another salon's owner, and nobody by a guess.
  expect(await remove(visit, employee)).toEqual(refused("not_allowed"));
  expect(await remove(elsewhere)).toEqual(refused("changed"));
  expect(await remove("x")).toEqual(refused("changed"));

  expect(await remove(visit)).toEqual({ ok: true });
  for (const id of [visit, childsVisit, cancelled]) {
    expect(await read(id)).toMatchObject({
      customer_name: "Silinmiş müşteri",
      appointment_contacts: [],
    });
  }
  for (const id of [someoneElse, elsewhere]) {
    expect(await read(id)).toMatchObject({
      customer_name: "Ayşe Deneme",
      appointment_contacts: [{ phone: expect.any(String) }],
    });
  }
  expect(await income()).toEqual(before);
  const found = await searchCustomers(
    { session: owner.client, db: admin },
    "0074",
    now,
  );
  expect(found).toMatchObject({ ok: true, customers: [] });
  // Gone is gone: a second time changes nothing.
  expect(await remove(visit)).toEqual(refused("changed"));
});

test("nobody disappears while they are still expected", async () => {
  const number = "+905000000076";
  const [past, ahead] = await Promise.all([
    add(salon, 13, "Veli Deneme", number),
    add(salon, 26, "Veli Deneme", number),
  ]);
  expect(await remove(past)).toEqual(refused("has_upcoming"));
  expect((await read(past)).customer_name).toBe("Veli Deneme");
  must(
    await admin
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", ahead)
      .select(),
  );
  expect(await remove(past)).toEqual({ ok: true });
});

test("without a number everyone of the same name goes", async () => {
  const [first, second, withNumber] = await Promise.all([
    add(salon, 14, "Işık Bey", null),
    add(salon, 15, "ışık bey", null),
    add(salon, 16, "Işık Bey", "+905000000077"),
  ]);
  expect(await remove(first)).toEqual({ ok: true });
  expect((await read(second)).customer_name).toBe("Silinmiş müşteri");
  expect((await read(withNumber)).customer_name).toBe("Işık Bey");
});
