import { afterAll, beforeAll, expect, test } from "vitest";
import {
  loadDaySchedule,
  loadFreeTimes,
  loadOpenHours,
} from "@/lib/day-schedule";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  must,
  type TestSalon,
  type TestUser,
} from "./helpers";

const DAY = "2030-06-03";
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser, otherOwner: TestUser;
let salon: TestSalon;
const ownerPhone = "+905000000021";
const employeePhone = "+905000000022";

beforeAll(async () => {
  [owner, employee, otherOwner] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
  ]);
  salon = await createSalon(salonIds, owner.id, employee.id);
  const add = async (
    staff_id: string,
    time: string,
    customer_name: string,
    phone: string,
    status = "booked",
  ) => {
    const { id } = must(
      await admin
        .from("appointments")
        .insert({
          salon_id: salon.id,
          staff_id,
          service_id: salon.serviceId,
          starts_at: `${time}+03:00`,
          customer_name,
          status,
        })
        .select("id")
        .single(),
    );
    must(
      await admin
        .from("appointment_contacts")
        .insert({ appointment_id: id, salon_id: salon.id, phone })
        .select(),
    );
  };
  await Promise.all([
    add(salon.ownerStaffId, `${DAY}T00:00:00`, "Gece yarısı", ownerPhone),
    add(salon.employeeStaffId, `${DAY}T10:00:00`, "Sabah", employeePhone),
    add(
      salon.employeeStaffId,
      `${DAY}T12:00:00`,
      "İptal",
      employeePhone,
      "cancelled",
    ),
    add(
      salon.employeeStaffId,
      `${DAY}T15:00:00`,
      "Gelmeyen",
      employeePhone,
      "no_show",
    ),
    add(salon.ownerStaffId, "2030-06-02T23:30:00", "Dün", ownerPhone),
    add(salon.ownerStaffId, "2030-06-04T00:00:00", "Yarın", ownerPhone),
    admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.ownerStaffId,
        kind: "block",
        starts_at: `${DAY}T17:00:00+03:00`,
        ends_at: `${DAY}T19:00:00+03:00`,
      })
      .select()
      .then(must),
  ]);
});

afterAll(() => cleanUp(salonIds, userIds));

test("the owner gets the Istanbul day in order, with every phone", async () => {
  const { entries, staff } = await loadDaySchedule(owner.client, salon.id, DAY);
  expect(
    entries.map((e) => [e.customerName, e.kind, e.status, e.phone]),
  ).toEqual([
    ["Gece yarısı", "appointment", "booked", ownerPhone],
    ["Sabah", "appointment", "booked", employeePhone],
    ["Gelmeyen", "appointment", "no_show", employeePhone],
    [null, "block", "booked", null],
  ]);
  expect(entries[1].serviceName).toBe("Saç");
  expect(staff.map((s) => s.name)).toEqual(["Çalışan", "Sahip"]);
});

test("the employee gets all hours but never another customer's phone", async () => {
  const schedule = await loadDaySchedule(employee.client, salon.id, DAY);
  expect(schedule.entries).toHaveLength(4);
  expect(schedule.entries.map((e) => e.phone)).toEqual([
    null,
    employeePhone,
    employeePhone,
    null,
  ]);
  expect(JSON.stringify(schedule)).not.toContain(ownerPhone);
});

test("someone from another salon gets nothing, even with the salon's id", async () => {
  expect(await loadDaySchedule(otherOwner.client, salon.id, DAY)).toEqual({
    staff: [],
    entries: [],
  });
});

test("opening hours come from the salon, with a usual day when closed", async () => {
  must(
    await admin
      .from("salon_hours")
      .update({ closes_at: "21:30" })
      .eq("salon_id", salon.id)
      .select(),
  );
  // Only Mondays are open here.
  expect(await loadOpenHours(employee.client, salon.id, DAY)).toEqual({
    from: 9 * 60,
    to: 21 * 60 + 30,
  });
  expect(await loadOpenHours(employee.client, salon.id, "2030-06-04")).toEqual({
    from: 9 * 60,
    to: 19 * 60,
  });
});

test("everyone sees who is away for the whole day", async () => {
  const away = async (user: TestUser) =>
    (await loadDaySchedule(user.client, salon.id, DAY)).staff.map((s) => [
      s.name,
      s.away,
    ]);
  const leave = async (staff_id: string | null, from: string, to: string) =>
    must(
      await admin
        .from("time_off")
        .insert({ salon_id: salon.id, staff_id, starts_at: from, ends_at: to })
        .select("id")
        .single(),
    ).id as string;
  const [start, end] = [`${DAY}T00:00:00+03:00`, "2030-06-04T00:00:00+03:00"];
  const ids = [
    await leave(salon.employeeStaffId, start, end),
    // Half a day is not a day off.
    await leave(salon.ownerStaffId, start, `${DAY}T12:00:00+03:00`),
  ];
  expect(await away(employee)).toEqual([
    ["Çalışan", "leave"],
    ["Sahip", undefined],
  ]);
  ids.push(await leave(null, start, end));
  expect(await away(owner)).toEqual([
    ["Çalışan", "leave"],
    ["Sahip", "holiday"],
  ]);
  must(await admin.from("time_off").delete().in("id", ids).select());
});

test("free times leave out breaks, leave and what is taken", async () => {
  // The owner has one 30 minute service; the employee performs none.
  must(
    await admin
      .from("time_off")
      .insert({
        salon_id: salon.id,
        staff_id: salon.ownerStaffId,
        starts_at: `${DAY}T09:00:00+03:00`,
        ends_at: `${DAY}T11:00:00+03:00`,
      })
      .select(),
  );
  const load = (user: TestUser, now: string) =>
    loadFreeTimes(user.client, salon.id, DAY, new Date(now));
  const at = (...times: string[]) =>
    times.map((t) => new Date(`${DAY}T${t}:00+03:00`).toISOString());

  // Leave until 11:00, break 13:00-14:00, blocked 17:00-19:00.
  expect((await load(owner, "2030-06-01T09:00:00Z"))[0]).toEqual({
    staffId: salon.ownerStaffId,
    times: expect.arrayContaining(at("11:00", "12:30", "14:00", "16:30")),
  });
  const [mine, ...others] = await load(owner, `${DAY}T15:10:00+03:00`);
  expect(others).toEqual([]);
  expect(mine.times.slice(0, 3)).toEqual(at("15:30", "16:00", "16:30"));
  for (const taken of at("17:00", "18:30")) {
    expect(mine.times).not.toContain(taken);
  }
  // Further ahead than customers can book: nobody's times, same people.
  expect(await load(owner, "2030-04-01T09:00:00Z")).toEqual([
    { staffId: salon.ownerStaffId, times: [] },
  ]);
  expect(await load(otherOwner, "2030-06-01T09:00:00Z")).toEqual([]);
});
