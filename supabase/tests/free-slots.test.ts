import { afterAll, beforeAll, expect, test } from "vitest";
import { findFreeSlots } from "@/lib/find-free-slots";
import {
  admin,
  cleanUp,
  createSalon,
  createUserId,
  must,
  type TestSalon,
} from "./helpers";

// The helper salon: Monday 09:00-19:00, salon break 13:00-14:00, the owner
// performs the only service (30 minutes), the employee is off on Mondays.
const MONDAY = "2030-06-03";
const now = new Date("2030-06-01T09:00:00Z");

const salonIds: string[] = [];
const userIds: string[] = [];
let salon: TestSalon;

const slots = (staffId: string | null, date = MONDAY) =>
  findFreeSlots(admin, {
    salonId: salon.id,
    serviceId: salon.serviceId,
    staffId,
    date,
    now,
  });

const clock = (list: { startsAt: string }[]) =>
  list.map((s) =>
    new Date(s.startsAt).toLocaleTimeString("tr-TR", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
    }),
  );

beforeAll(async () => {
  const [owner, employee] = await Promise.all([
    createUserId(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, owner, employee);
});

afterAll(() => cleanUp(salonIds, userIds));

test("the day's rows combine into free times", async () => {
  const appointment = {
    salon_id: salon.id,
    staff_id: salon.ownerStaffId,
    service_id: salon.serviceId,
    customer_name: "Gizli Müşteri",
  };
  must(
    await admin
      .from("appointments")
      .insert([
        {
          ...appointment,
          starts_at: `${MONDAY}T10:00:00+03:00`,
          status: "booked",
        },
        {
          ...appointment,
          starts_at: `${MONDAY}T11:00:00+03:00`,
          status: "cancelled",
        },
      ])
      .select(),
  );

  const found = await slots(null);
  expect(clock(found)).toEqual([
    "09:00", "09:30", "10:30", "11:00", "11:30", "12:00", "12:30",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00",
    "17:30", "18:00", "18:30",
  ]);
  expect(found[0]).toEqual({
    startsAt: "2030-06-03T06:00:00.000Z",
    staffIds: [salon.ownerStaffId],
  });
  expect(JSON.stringify(found)).not.toContain("Gizli");
});

test("only staff who perform the service are offered, by their own hours", async () => {
  expect(await slots(salon.employeeStaffId)).toEqual([]);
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
  // Performs it now, but has Mondays off.
  expect(await slots(salon.employeeStaffId)).toEqual([]);

  must(
    await admin
      .from("staff_hours")
      .update({ is_off: false, opens_at: "10:00", closes_at: "11:00" })
      .eq("staff_id", salon.employeeStaffId)
      .select(),
  );
  expect(clock(await slots(salon.employeeStaffId))).toEqual(["10:00", "10:30"]);

  // "Fark etmez": the owner is taken at 10:00, both are free at 10:30.
  const either = await slots(null);
  const free = (time: string) => either[clock(either).indexOf(time)].staffIds;
  expect(free("10:00")).toEqual([salon.employeeStaffId]);
  expect(free("10:30").toSorted()).toEqual(
    [salon.ownerStaffId, salon.employeeStaffId].toSorted(),
  );
});

test("salon-wide leave and closed days have no times", async () => {
  expect(await slots(null, "2030-06-04")).toEqual([]);
  must(
    await admin
      .from("time_off")
      .insert({
        salon_id: salon.id,
        starts_at: "2030-06-10T00:00:00+03:00",
        ends_at: "2030-06-11T00:00:00+03:00",
      })
      .select(),
  );
  expect(await slots(null, "2030-06-10")).toEqual([]);
  expect((await slots(null, "2030-06-17")).length).toBeGreaterThan(0);
});

test("a salon with a closed subscription offers nothing", async () => {
  const setActive = (subscription_active: boolean) =>
    admin
      .from("salons")
      .update({ subscription_active })
      .eq("id", salon.id)
      .select();
  must(await setActive(false));
  expect(await slots(null)).toEqual([]);
  must(await setActive(true));
  expect((await slots(null)).length).toBeGreaterThan(0);
});
