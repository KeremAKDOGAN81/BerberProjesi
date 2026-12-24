import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { findFreeSlots } from "@/lib/find-free-slots";
import {
  addAppointment,
  blockHours,
  changeEntry,
  loadBookingOptions,
  type NewAppointment,
  type OwnerClients,
} from "@/lib/owner-schedule";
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

// The owner performs the only service; Mondays 09:00-19:00, break 13:00-14:00.
const now = new Date("2030-06-01T09:00:00Z");
const [MONDAY, NEXT, THIRD] = ["2030-06-03", "2030-06-10", "2030-06-17"];
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser, otherOwner: TestUser;
let salon: TestSalon, otherSalon: TestSalon;

const as = (user: TestUser): OwnerClients => ({
  session: user.client,
  db: admin,
});
const input = (extra: Partial<NewAppointment> = {}): NewAppointment => ({
  serviceId: salon.serviceId,
  staffId: salon.ownerStaffId,
  date: MONDAY,
  time: "10:00",
  customerName: "Ayşe Deneme",
  phone: "",
  ...extra,
});
const refused = (error: string) => ({ ok: false, error });

const isFree = async (time: string, date = MONDAY) => {
  const slots = await findFreeSlots(admin, {
    salonId: salon.id,
    serviceId: salon.serviceId,
    staffId: salon.ownerStaffId,
    date,
    now,
  });
  const startsAt = new Date(`${date}T${time}:00+03:00`).toISOString();
  return slots.some((slot) => slot.startsAt === startsAt);
};
const entryAt = async (time: string, date = MONDAY) =>
  must(
    await admin
      .from("appointments")
      .select("id, status, customer_name, price, appointment_contacts(phone)")
      .eq("salon_id", salon.id)
      .eq("staff_id", salon.ownerStaffId)
      .eq("starts_at", `${date}T${time}:00+03:00`)
      .neq("status", "cancelled")
      .single(),
  );
const rowCount = async (salonId: string) =>
  must(await admin.from("appointments").select("id").eq("salon_id", salonId))
    .length;

beforeAll(async () => {
  [owner, employee, otherOwner] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
  ]);
  salon = await createSalon(salonIds, owner.id, employee.id);
  otherSalon = await createSalon(salonIds, otherOwner.id, employee.id);
});
afterAll(() => cleanUp(salonIds, userIds));

test("an added appointment takes the hour and cancelling frees it", async () => {
  expect(await isFree("10:00")).toBe(true);
  expect(
    await addAppointment(as(owner), input({ phone: "0500 111 22 33" }), now),
  ).toEqual({ ok: true });
  expect(await isFree("10:00")).toBe(false);
  const entry = await entryAt("10:00");
  expect(entry).toMatchObject({
    customer_name: "Ayşe Deneme",
    price: 300,
    appointment_contacts: [{ phone: "+905001112233" }],
  });
  expect(await addAppointment(as(owner), input({ time: "10:15" }), now)).toEqual(
    refused("conflict"),
  );

  expect(await changeEntry(as(owner), entry.id, "cancel", now)).toEqual({
    ok: true,
  });
  expect(await isFree("10:00")).toBe(true);
  expect(await changeEntry(as(owner), entry.id, "cancel", now)).toEqual(
    refused("changed"),
  );
});

test("the owner may go past usual hours, breaks and the two-booking limit", async () => {
  for (const time of ["07:10", "13:00", "20:00"]) {
    expect(
      await addAppointment(
        as(owner),
        input({ time, phone: "05000000041" }),
        now,
      ),
      time,
    ).toEqual({ ok: true });
  }
  expect((await entryAt("07:10")).appointment_contacts).toEqual([
    { phone: "+905000000041" },
  ]);
});

test("blocked hours disappear from the free times until reopened", async () => {
  const block = { staffId: salon.ownerStaffId, date: NEXT };
  expect(
    await blockHours(as(owner), { ...block, from: "15:00", to: "16:00" }, now),
  ).toEqual({ ok: true });
  expect(await isFree("15:30", NEXT)).toBe(false);
  expect(await isFree("16:00", NEXT)).toBe(true);
  expect(
    await blockHours(as(owner), { ...block, from: "15:30", to: "17:00" }, now),
  ).toEqual(refused("conflict"));
  const { id } = await entryAt("15:00", NEXT);
  expect(await changeEntry(as(owner), id, "no_show", new Date("2031-01-01"))).toEqual(
    refused("changed"),
  );
  expect(await changeEntry(as(owner), id, "cancel", now)).toEqual({ ok: true });
  expect(await isFree("15:30", NEXT)).toBe(true);
});

test("blocking for the whole team is all or nothing", async () => {
  must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        service_id: salon.serviceId,
        starts_at: `${THIRD}T10:00:00+03:00`,
        customer_name: "Mehmet Deneme",
      })
      .select(),
  );
  const everyone = { staffId: null, date: THIRD };
  const before = await rowCount(salon.id);
  expect(
    await blockHours(as(owner), { ...everyone, from: "09:30", to: "11:00" }, now),
  ).toEqual(refused("conflict"));
  expect(await rowCount(salon.id)).toBe(before);
  expect(
    await blockHours(as(owner), { ...everyone, from: "11:00", to: "12:00" }, now),
  ).toEqual({ ok: true });
  expect(await rowCount(salon.id)).toBe(before + 2);
});

test("a no-show can be marked once it has started, and corrected", async () => {
  await addAppointment(as(owner), input({ date: NEXT, time: "09:00" }), now);
  const { id } = await entryAt("09:00", NEXT);
  const later = new Date(`${NEXT}T09:05:00+03:00`);
  expect(await changeEntry(as(owner), id, "no_show", now)).toEqual(
    refused("changed"),
  );
  expect(await changeEntry(as(owner), id, "no_show", later)).toEqual({ ok: true });
  expect((await entryAt("09:00", NEXT)).status).toBe("no_show");
  expect(await changeEntry(as(owner), id, "undo_no_show", later)).toEqual({
    ok: true,
  });
  expect((await entryAt("09:00", NEXT)).status).toBe("booked");
});

describe("who may change the calendar", () => {
  test("an employee, a visitor and another salon's owner are refused", async () => {
    await addAppointment(as(owner), input({ date: NEXT, time: "17:00" }), now);
    const { id } = await entryAt("17:00", NEXT);
    const before = await rowCount(salon.id);
    const block = {
      staffId: salon.ownerStaffId,
      date: NEXT,
      from: "18:00",
      to: "18:30",
    };
    for (const session of [employee.client, visitor]) {
      const clients = { session, db: admin };
      const free = input({ date: NEXT, time: "18:00" });
      expect(await addAppointment(clients, free, now)).toEqual(
        refused("not_allowed"),
      );
      expect(await blockHours(clients, block, now)).toEqual(
        refused("not_allowed"),
      );
      expect(await changeEntry(clients, id, "cancel", now)).toEqual(
        refused("not_allowed"),
      );
    }
    const stranger = as(otherOwner);
    expect(await changeEntry(stranger, id, "cancel", now)).toEqual(
      refused("changed"),
    );
    expect(await blockHours(stranger, block, now)).toEqual(
      refused("not_offered"),
    );
    expect(
      await addAppointment(stranger, input({ date: NEXT, time: "18:00" }), now),
    ).toEqual(refused("not_offered"));
    expect((await entryAt("17:00", NEXT)).status).toBe("booked");
    expect(await rowCount(salon.id)).toBe(before);
    expect(await rowCount(otherSalon.id)).toBe(0);
  });

  test("the panel forms list only the owner's own salon", async () => {
    const options = await loadBookingOptions(owner.client, salon.id);
    expect(options.services.map((s) => s.id)).toEqual([salon.serviceId]);
    expect(options.staff.find((s) => s.id === salon.ownerStaffId)).toMatchObject({
      serviceIds: [salon.serviceId],
    });
    expect(await loadBookingOptions(owner.client, otherSalon.id)).toEqual({
      services: [],
      staff: [],
    });
  });
});

test.each<[Partial<NewAppointment>, string]>([
  [{ customerName: " " }, "invalid_name"],
  [{ phone: "123" }, "invalid_phone"],
  [{ date: "2030-05-31" }, "invalid_date"],
  [{ date: "2031-06-02" }, "invalid_date"],
  [{ time: "" }, "invalid_time"],
  [{ time: "25:00" }, "invalid_time"],
  [{ staffId: "x" }, "invalid_request"],
])("refuses %o", async (extra, error) => {
  expect(
    await addAppointment(as(owner), input({ time: "16:00", ...extra }), now),
  ).toEqual(refused(error));
});

test("refuses staff who do not perform the service, bad ranges and a closed salon", async () => {
  expect(
    await addAppointment(
      as(owner),
      input({ staffId: salon.employeeStaffId, time: "16:00" }),
      now,
    ),
  ).toEqual(refused("not_offered"));
  expect(
    await blockHours(
      as(owner),
      { staffId: null, date: MONDAY, from: "12:00", to: "12:00" },
      now,
    ),
  ).toEqual(refused("invalid_time"));
  must(
    await admin
      .from("salons")
      .update({ subscription_active: false })
      .eq("id", salon.id)
      .select(),
  );
  expect(await addAppointment(as(owner), input({ time: "16:00" }), now)).toEqual(
    refused("salon_closed"),
  );
});
