import { afterAll, beforeAll, expect, test } from "vitest";
import { searchCustomers } from "@/lib/customers";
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

const now = new Date("2030-06-03T12:00:00+03:00");
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser;
let salon: TestSalon, otherSalon: TestSalon;

const add = async (
  { id: salon_id, ownerStaffId, serviceId }: TestSalon,
  time: string,
  customer_name: string,
  phone: string | null,
  status = "booked",
) => {
  const { id } = must(
    await admin
      .from("appointments")
      .insert({
        salon_id,
        staff_id: ownerStaffId,
        service_id: serviceId,
        starts_at: `${time}:00+03:00`,
        customer_name,
        status,
      })
      .select("id")
      .single(),
  );
  if (phone) {
    must(
      await admin
        .from("appointment_contacts")
        .insert({ appointment_id: id, salon_id, phone })
        .select(),
    );
  }
  return id as string;
};

const find = async (text: string, who = owner) => {
  const result = await searchCustomers(
    { session: who.client, db: admin },
    text,
    now,
  );
  if (!result.ok) throw new Error(result.error);
  return result.customers;
};
const names = async (text: string) => (await find(text)).map((c) => c.name);

beforeAll(async () => {
  let otherOwner: string;
  [owner, employee, otherOwner] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, owner.id, employee.id);
  otherSalon = await createSalon(salonIds, otherOwner, employee.id);

  const isik = "+905321112233";
  await Promise.all([
    ...[1, 2, 3, 4, 5].map((month) =>
      add(salon, `2030-0${month}-04T10:00`, "Işık Çağlar", isik),
    ),
    add(salon, "2030-02-05T10:00", "Işık Çağlar", isik, "no_show"),
    add(salon, "2030-06-10T10:00", "Işık Çağlar", isik),
    add(salon, "2030-06-05T10:00", "Oğul Çağlar", isik),
    add(salon, "2030-06-06T10:00", "Oğul Çağlar", isik, "cancelled"),
    add(salon, "2030-06-04T10:00", "İlker Şen", "+905339998877"),
    add(salon, "2030-05-14T10:00", "Ali Veli", null),
    add(salon, "2030-05-21T10:00", "ali veli", null),
    // One no longer has a name to be found by.
    add(salon, "2030-05-22T10:00", "Silinmiş müşteri", null).then(async (id) =>
      must(
        await admin
          .from("appointments")
          .update({ customer_removed_at: now.toISOString() })
          .eq("id", id)
          .select(),
      ),
    ),
    add(otherSalon, "2030-06-05T10:00", "Işık Başka", isik),
  ]);
});
afterAll(() => cleanUp(salonIds, userIds));

test("finds a name however it is typed, whoever comes next first", async () => {
  // The newest appointment gives the name of a shared number.
  expect(await names("isik")).toEqual(["Işık Çağlar"]);
  expect(await names("CAGLAR ışık")).toEqual(["Işık Çağlar"]);
  expect(await names("oğul")).toEqual(["Işık Çağlar"]);
  expect(await names("ilker")).toEqual(["İlker Şen"]);
  expect(await names("LK")).toEqual(["İlker Şen"]);
  expect(await names("ali veli")).toEqual(["ali veli"]);
  expect(await names("%%")).toEqual([]);
  expect(await names("silinmiş")).toEqual([]);
  // The one from tomorrow, the one from the day after, the one of the past.
  expect(await names("l i")).toEqual(["İlker Şen", "Işık Çağlar", "ali veli"]);
});

test("finds a number by any part and in any way of writing", async () => {
  for (const typed of [
    "0532 111 22 33",
    "+90 532 111 22 33",
    "905321112233",
    "2233",
    "0532",
  ]) {
    expect(await names(typed), typed).toEqual(["Işık Çağlar"]);
  }
  expect(await names("0533")).toEqual(["İlker Şen"]);
  expect(await names("5550")).toEqual([]);
});

test("shows what is ahead, the last five and how reliable they are", async () => {
  const [customer] = await find("2233");
  expect(customer).toMatchObject({
    phone: "+905321112233",
    visits: 5,
    noShows: 1,
  });
  expect(customer.ahead.map((a) => [a.customerName, a.startsAt])).toEqual([
    ["Oğul Çağlar", expect.stringContaining("2030-06-05T07:00")],
    ["Işık Çağlar", expect.stringContaining("2030-06-10T07:00")],
  ]);
  expect(customer.before.map((a) => a.status)).toEqual([
    "cancelled",
    "booked",
    "booked",
    "booked",
    "no_show",
  ]);
  const [nameless] = await find("Ali Veli");
  expect(nameless).toMatchObject({ phone: null, visits: 2, ahead: [] });
});

test("only the owner may search, with something to go by", async () => {
  const ask = (who: TestUser, text: string) =>
    searchCustomers({ session: who.client, db: admin }, text, now);
  expect(await ask(employee, "2233")).toEqual({
    ok: false,
    error: "not_allowed",
  });
  for (const text of ["", " ", "a", "12", "+90"]) {
    expect(await ask(owner, text)).toEqual({ ok: false, error: "too_short" });
  }
  // The function itself is closed to everyone who is signed in.
  const { error } = await owner.client.rpc("search_customers", {
    p_salon_id: salon.id,
    p_words: ["a"],
    p_digits: null,
    p_now: now.toISOString(),
    p_limit: 5,
  });
  expect(error?.code).toBe("42501");
});
