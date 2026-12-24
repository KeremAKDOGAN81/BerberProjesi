import { afterAll, beforeAll, describe, expect, test } from "vitest";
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

const OVERLAP = "23P01";
const DEADLOCK = "40P01";
const DENIED = "42501";

const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser, otherOwner: TestUser, otherEmployee: TestUser;
let salon: TestSalon, otherSalon: TestSalon;

// Every test uses its own day so they cannot affect each other.
let day = 0;
function nextDay() {
  const date = new Date(Date.UTC(2030, 0, 1 + day++)).toISOString().slice(0, 10);
  return (time: string) => `${date}T${time}:00Z`;
}

const book = (starts_at: string, extra: object = {}) =>
  admin
    .from("appointments")
    .insert({
      salon_id: salon.id,
      staff_id: salon.employeeStaffId,
      service_id: salon.serviceId,
      customer_name: "Test Müşteri",
      starts_at,
      ...extra,
    })
    .select()
    .single();

const block = (starts_at: string, ends_at: string) =>
  admin
    .from("appointments")
    .insert({
      salon_id: salon.id,
      staff_id: salon.employeeStaffId,
      kind: "block",
      starts_at,
      ends_at,
    })
    .select()
    .single();

function expectOneWinner(results: { error: { code: string } | null }[]) {
  expect(results.filter((r) => !r.error)).toHaveLength(1);
  for (const { error } of results) {
    // Postgres may settle a tie as a deadlock; the loser is refused either way.
    if (error) expect([OVERLAP, DEADLOCK]).toContain(error.code);
  }
}

beforeAll(async () => {
  [owner, employee, otherOwner, otherEmployee] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
  ]);
  [salon, otherSalon] = await Promise.all([
    createSalon(salonIds, owner.id, employee.id),
    createSalon(salonIds, otherOwner.id, otherEmployee.id),
  ]);
});

afterAll(() => cleanUp(salonIds, userIds));

describe("no double booking", () => {
  test("only one of many simultaneous appointments is accepted", async () => {
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        const at = nextDay();
        expectOneWinner(
          await Promise.all(Array.from({ length: 6 }, () => book(at("10:00")))),
        );
      }),
    );
  });

  test("an appointment and a block cannot both take the hour", async () => {
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        const at = nextDay();
        expectOneWinner(
          await Promise.all([
            book(at("10:00")),
            block(at("09:00"), at("12:00")),
          ]),
        );
      }),
    );
  });

  test("partial overlap is refused, back to back is fine", async () => {
    const at = nextDay();
    must(await book(at("10:00")));
    expect((await book(at("10:15"))).error?.code).toBe(OVERLAP);
    expect((await book(at("09:45"))).error?.code).toBe(OVERLAP);
    must(await book(at("10:30")));
    must(await book(at("09:30")));
  });

  test("another staff member can take the same hour", async () => {
    const at = nextDay();
    must(await book(at("10:00")));
    must(await book(at("10:00"), { staff_id: salon.ownerStaffId }));
  });

  test("cancelling frees the hour, and it cannot be un-cancelled over a new one", async () => {
    const at = nextDay();
    const first = must(await book(at("10:00")));
    const setStatus = (status: string) =>
      admin
        .from("appointments")
        .update({ status })
        .eq("id", first.id)
        .select()
        .single();
    must(await setStatus("cancelled"));
    must(await book(at("10:00")));
    expect((await setStatus("booked")).error?.code).toBe(OVERLAP);
  });

  test("moving an appointment onto another is refused", async () => {
    const at = nextDay();
    must(await book(at("10:00")));
    const second = must(await book(at("11:00")));
    const { error } = await admin
      .from("appointments")
      .update({ starts_at: at("10:00"), ends_at: at("10:30") })
      .eq("id", second.id);
    expect(error?.code).toBe(OVERLAP);
  });
});

test("price and duration are copied from the service and stay put", async () => {
  const at = nextDay();
  const service = must(
    await admin
      .from("services")
      .insert({
        salon_id: salon.id,
        name: "Sakal",
        duration_minutes: 45,
        price: 200,
      })
      .select()
      .single(),
  );
  // The caller's own numbers are ignored.
  const created = must(
    await book(at("10:00"), {
      service_id: service.id,
      price: 1,
      duration_minutes: 5,
    }),
  );
  must(
    await admin
      .from("services")
      .update({ price: 999, duration_minutes: 60 })
      .eq("id", service.id)
      .select(),
  );
  const stored = must(
    await admin.from("appointments").select().eq("id", created.id).single(),
  );
  expect(stored).toMatchObject({ price: 200, duration_minutes: 45 });
  expect(new Date(stored.ends_at)).toEqual(new Date(at("10:45")));
});

test("a no-show is recorded, but only for appointments", async () => {
  const at = nextDay();
  const appointment = must(await book(at("10:00")));
  const blocked = must(await block(at("12:00"), at("13:00")));
  const markNoShow = (id: string) =>
    admin
      .from("appointments")
      .update({ status: "no_show" })
      .eq("id", id)
      .select();
  must(await markNoShow(appointment.id));
  expect((await markNoShow(blocked.id)).error?.code).toBe("23514");
});

test("an appointment cannot use another salon's staff or service", async () => {
  const at = nextDay();
  const [staff, service] = await Promise.all([
    book(at("10:00"), { staff_id: otherSalon.employeeStaffId }),
    book(at("11:00"), { service_id: otherSalon.serviceId }),
  ]);
  expect(staff.error?.code).toBe("23503");
  expect(service.error).not.toBeNull();
});

describe("who sees what, asking the API directly", () => {
  let ofOwner: string, ofEmployee: string;
  const ownerPhone = "+905000000001";
  const employeePhone = "+905000000002";

  beforeAll(async () => {
    const at = nextDay();
    [ofOwner, ofEmployee] = (
      await Promise.all([
        book(at("10:00"), { staff_id: salon.ownerStaffId }),
        book(at("10:00")),
      ])
    ).map((r) => must(r).id as string);
    must(
      await admin
        .from("appointment_contacts")
        .insert([
          { appointment_id: ofOwner, salon_id: salon.id, phone: ownerPhone },
          { appointment_id: ofEmployee, salon_id: salon.id, phone: employeePhone },
        ])
        .select(),
    );
  });

  const phonesFor = async (user: TestUser) =>
    must(await user.client.from("appointment_contacts").select("phone"))
      .map((c) => c.phone as string)
      .sort();

  test("employee sees all hours but only own customers' phones", async () => {
    const seen = must(
      await employee.client
        .from("appointments")
        .select("id, starts_at, appointment_contacts(phone)")
        .in("id", [ofOwner, ofEmployee]),
    );
    expect(seen).toHaveLength(2);
    expect(JSON.stringify(seen)).toContain(employeePhone);
    expect(JSON.stringify(seen)).not.toContain(ownerPhone);
    expect(await phonesFor(employee)).toEqual([employeePhone]);
    const direct = must(
      await employee.client
        .from("appointment_contacts")
        .select()
        .eq("appointment_id", ofOwner),
    );
    expect(direct).toEqual([]);
  });

  test("owner sees every phone in the salon", async () => {
    expect(await phonesFor(owner)).toEqual([ownerPhone, employeePhone]);
  });

  test("another salon sees nothing", async () => {
    for (const user of [otherOwner, otherEmployee]) {
      expect(await phonesFor(user)).toEqual([]);
      expect(must(await user.client.from("appointments").select("id"))).toEqual(
        [],
      );
    }
  });

  test("a visitor is refused", async () => {
    for (const table of ["appointments", "appointment_contacts"]) {
      expect((await visitor.from(table).select("*")).error?.code).toBe(DENIED);
    }
  });

  test("employee cannot read appointment prices", async () => {
    const { error } = await employee.client.from("appointments").select("price");
    expect(error?.code).toBe(DENIED);
  });

  test("employee cannot write appointments or contacts", async () => {
    const at = nextDay();
    const { client } = employee;
    const attempts = await Promise.all([
      client.from("appointments").insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        service_id: salon.serviceId,
        customer_name: "X",
        starts_at: at("10:00"),
      }),
      client
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", ofEmployee),
      client.from("appointments").delete().eq("id", ofEmployee),
      client
        .from("appointment_contacts")
        .update({ phone: ownerPhone })
        .eq("appointment_id", ofEmployee),
      client
        .from("appointment_contacts")
        .delete()
        .eq("appointment_id", ofEmployee),
    ]);
    for (const { error } of attempts) expect(error?.code).toBe(DENIED);
  });
});

test("only Turkish mobile numbers in one format are stored", async () => {
  const at = nextDay();
  const { id } = must(await book(at("10:00")));
  for (const phone of ["05001112233", "+902121112233", "+90500111223"]) {
    const { error } = await admin
      .from("appointment_contacts")
      .insert({ appointment_id: id, salon_id: salon.id, phone });
    expect(error?.code, phone).toBe("23514");
  }
});
