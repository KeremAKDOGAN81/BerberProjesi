import { afterAll, beforeAll, expect, test } from "vitest";
import { loadCustomerHistories } from "@/lib/customer-history";
import {
  admin,
  cleanUp,
  createSalon,
  createUserId,
  must,
  type TestSalon,
} from "./helpers";

const DAY = "2030-06-03";
const salonIds: string[] = [];
const userIds: string[] = [];
let salon: TestSalon, otherSalon: TestSalon;

const add = async (
  { id: salon_id, ownerStaffId, serviceId }: TestSalon,
  time: string,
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
        customer_name: "Deneme Müşteri",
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

beforeAll(async () => {
  const [owner, employee, otherOwner] = await Promise.all([
    createUserId(userIds),
    createUserId(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, owner, employee);
  otherSalon = await createSalon(salonIds, otherOwner, employee);
});
afterAll(() => cleanUp(salonIds, userIds));

test("counts what the same number did before, in this salon only", async () => {
  const regular = "+905000000071";
  const newcomer = "+905000000072";
  await Promise.all([
    add(salon, "2030-04-01T10:00", regular),
    add(salon, "2030-05-06T10:00", regular),
    add(salon, "2030-05-13T10:00", regular, "no_show"),
    add(salon, "2030-05-20T10:00", regular, "cancelled"),
    add(salon, "2030-05-20T12:00", newcomer, "cancelled"),
    add(otherSalon, "2030-05-27T10:00", regular),
    add(otherSalon, "2030-05-27T11:00", newcomer, "no_show"),
  ]);
  const [morning, evening, first, nameless] = await Promise.all([
    add(salon, `${DAY}T10:00`, regular),
    add(salon, `${DAY}T18:00`, regular),
    add(salon, `${DAY}T11:00`, newcomer),
    add(salon, `${DAY}T12:00`, null),
  ]);
  const at = (time: string) =>
    loadCustomerHistories(
      admin,
      salon.id,
      DAY,
      new Date(`${DAY}T${time}:00+03:00`),
    );
  const { name } = must(
    await admin
      .from("services")
      .select("name")
      .eq("id", salon.serviceId)
      .single(),
  );
  const known = {
    visits: 2,
    noShows: 1,
    last: {
      startsAt: expect.stringContaining("2030-05-06T07:00:00"),
      serviceName: name,
    },
  };
  const before = await at("09:00");
  expect(before).toEqual({
    [morning]: known,
    // This morning's visit has not happened yet.
    [evening]: known,
    [first]: { visits: 0, noShows: 0, last: null },
  });
  expect(before[nameless]).toBeUndefined();
  const after = await at("16:00");
  expect(after[morning]).toEqual(known);
  expect(after[evening].visits).toBe(3);
});
