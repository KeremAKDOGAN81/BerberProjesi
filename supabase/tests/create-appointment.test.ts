import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
  createAppointment,
  type BookingRequest,
  type BookingResult,
} from "@/lib/create-appointment";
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

// Two staff members, both working Mondays 09:00-19:00 and performing the only
// service (30 minutes). Salon break 13:00-14:00.
const now = new Date("2030-06-01T09:00:00Z");
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser;
let salon: TestSalon & { slug: string };
let otherSalon: TestSalon & { slug: string };

let phoneCounter = 1000000;
const newPhone = () => `0500${phoneCounter++}`;
const monday = (time: string, day = "03") =>
  new Date(`2030-06-${day}T${time}:00+03:00`).toISOString();

const book = (startsAt: string, extra: Partial<BookingRequest> = {}) =>
  createAppointment(
    admin,
    {
      salonSlug: salon.slug,
      serviceId: salon.serviceId,
      staffId: salon.ownerStaffId,
      startsAt,
      customerName: "Gizli Müşteri",
      phone: newPhone(),
      ...extra,
    },
    now,
  );

const accepted = (results: BookingResult[]) => results.filter((r) => r.ok);
const errors = (results: BookingResult[]) =>
  results.flatMap((r) => (r.ok ? [] : [r.error]));

async function preparedSalon(ownerId: string, employeeId: string) {
  const created = await createSalon(salonIds, ownerId, employeeId);
  const [, , withSlug] = await Promise.all([
    admin
      .from("staff_services")
      .insert({
        salon_id: created.id,
        staff_id: created.employeeStaffId,
        service_id: created.serviceId,
      })
      .select()
      .then(must),
    admin
      .from("staff_hours")
      .delete()
      .eq("salon_id", created.id)
      .select()
      .then(must),
    admin
      .from("salons")
      .select("slug")
      .eq("id", created.id)
      .single()
      .then(must),
  ]);
  return { ...created, slug: withSlug.slug as string };
}

beforeAll(async () => {
  [owner, employee] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
  ]);
  [salon, otherSalon] = await Promise.all([
    preparedSalon(owner.id, employee.id),
    preparedSalon(owner.id, employee.id),
  ]);
});

afterAll(() => cleanUp(salonIds, userIds));

test("stores the booking and returns nothing about the customer", async () => {
  const startsAt = monday("09:00");
  const result = await book(startsAt, {
    customerName: "  Gizli   Müşteri ",
    phone: "0 (500) 999 88 77",
  });
  expect(result).toEqual({ ok: true, startsAt, staffId: salon.ownerStaffId });

  const stored = must(
    await admin
      .from("appointments")
      .select("customer_name, price, status, appointment_contacts(phone)")
      .eq("salon_id", salon.id)
      .eq("starts_at", startsAt)
      .single(),
  );
  expect(stored).toMatchObject({
    customer_name: "Gizli Müşteri",
    price: 300,
    status: "booked",
  });
  expect(JSON.stringify(stored)).toContain("+905009998877");

  const refused = await book(startsAt);
  expect(refused).toEqual({ ok: false, error: "slot_taken" });
});

test.each([
  ["between slots", () => monday("10:15")],
  ["during the break", () => monday("13:00")],
  ["after closing", () => monday("19:00")],
  ["on a closed day", () => monday("10:00", "04")],
  ["beyond 30 days", () => new Date("2030-07-08T10:00:00+03:00").toISOString()],
  ["in the past", () => new Date("2030-05-27T10:00:00+03:00").toISOString()],
])("refuses a time that is not on offer: %s", async (_, startsAt) => {
  expect(await book(startsAt())).toEqual({ ok: false, error: "slot_taken" });
});

test("refuses staff and services of another salon", async () => {
  const startsAt = monday("18:00");
  expect(
    errors([
      await book(startsAt, { staffId: otherSalon.ownerStaffId }),
      await book(startsAt, { serviceId: otherSalon.serviceId }),
    ]),
  ).toEqual(["slot_taken", "slot_taken"]);
});

test.each<[string, Partial<BookingRequest>, string]>([
  ["empty name", { customerName: " " }, "invalid_name"],
  ["long name", { customerName: "a".repeat(101) }, "invalid_name"],
  ["landline", { phone: "02121112233" }, "invalid_phone"],
  ["bad service id", { serviceId: "x" }, "invalid_request"],
  ["bad staff id", { staffId: "x" }, "invalid_request"],
  ["bad time", { startsAt: "yarın" }, "invalid_request"],
  ["wrong types", { phone: 5 as never }, "invalid_phone"],
  ["unknown salon", { salonSlug: "boyle-bir-salon-yok" }, "salon_closed"],
])("refuses %s", async (_, extra, error) => {
  expect(await book(monday("18:30"), extra)).toEqual({ ok: false, error });
});

describe("simultaneous requests", () => {
  test("one chosen staff member is booked once", async () => {
    const results = await Promise.all(
      Array.from({ length: 6 }, () => book(monday("10:00", "10"))),
    );
    expect(accepted(results)).toHaveLength(1);
    expect(new Set(errors(results))).toEqual(new Set(["slot_taken"]));
  });

  test("fark etmez fills each free staff member once, then refuses", async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        book(monday("11:00", "10"), { staffId: null }),
      ),
    );
    const staff = results.flatMap((r) => (r.ok ? [r.staffId] : []));
    expect(staff.toSorted()).toEqual(
      [salon.ownerStaffId, salon.employeeStaffId].toSorted(),
    );
    expect(errors(results)).toEqual(Array(3).fill("slot_taken"));
  });

  test("one number cannot slip past the limit of two", async () => {
    const phone = newPhone();
    const results = await Promise.all(
      ["14:00", "14:30", "15:00", "15:30", "16:00"].map((time) =>
        book(monday(time, "10"), { phone }),
      ),
    );
    expect(accepted(results)).toHaveLength(2);
    expect(errors(results)).toEqual(Array(3).fill("limit_reached"));
  });
});

test("the limit counts per salon, and cancelling makes room", async () => {
  const phone = newPhone();
  const first = monday("09:00", "17");
  must({ data: true, error: errors([await book(first, { phone })])[0] ?? null });
  expect((await book(monday("10:00", "17"), { phone })).ok).toBe(true);
  // The same number written differently is still the same number.
  const again = { phone: `+90 ${phone.slice(1)}` };
  expect(await book(monday("11:00", "17"), again)).toEqual({
    ok: false,
    error: "limit_reached",
  });
  expect(
    (
      await book(monday("11:00", "17"), {
        phone,
        salonSlug: otherSalon.slug,
        serviceId: otherSalon.serviceId,
        staffId: otherSalon.ownerStaffId,
      })
    ).ok,
  ).toBe(true);

  must(
    await admin
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("salon_id", salon.id)
      .eq("starts_at", first)
      .select(),
  );
  expect((await book(monday("11:00", "17"), again)).ok).toBe(true);
});

describe("the database function itself", () => {
  const callAs = (client: typeof admin, target: TestSalon) =>
    client.rpc("book_appointment", {
      p_salon_id: target.id,
      p_staff_id: target.ownerStaffId,
      p_service_id: target.serviceId,
      p_starts_at: monday("09:00", "24"),
      p_customer_name: "Test Müşteri",
      p_phone: "+905000000009",
    });

  test("cannot be called by visitors, employees or owners", async () => {
    for (const client of [visitor, employee.client, owner.client]) {
      expect((await callAs(client, salon)).error?.code).toBe("42501");
    }
  });

  test("a closed subscription refuses bookings on both levels", async () => {
    must(
      await admin
        .from("salons")
        .update({ subscription_active: false })
        .eq("id", otherSalon.id)
        .select(),
    );
    expect(
      await book(monday("09:00", "24"), {
        salonSlug: otherSalon.slug,
        serviceId: otherSalon.serviceId,
        staffId: otherSalon.ownerStaffId,
      }),
    ).toEqual({ ok: false, error: "salon_closed" });
    expect((await callAs(admin, otherSalon)).error?.message).toBe(
      "salon_closed",
    );
  });
});
