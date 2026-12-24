import { randomUUID } from "node:crypto";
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

const salonTables = [
  "staff",
  "services",
  "staff_services",
  "salon_hours",
  "staff_hours",
  "breaks",
  "time_off",
] as const;

const salonIds: string[] = [];
const userIds: string[] = [];
let ownerA: TestUser, employeeA: TestUser, ownerB: TestUser, employeeB: TestUser;
let salonA: TestSalon, salonB: TestSalon;

/** One valid new row per table, so a refusal can only come from permissions. */
const newRows = (salon: TestSalon): Record<string, object> => ({
  staff: { salon_id: salon.id, name: "Yeni" },
  services: { salon_id: salon.id, name: "Yeni", duration_minutes: 30, price: 1 },
  staff_services: {
    salon_id: salon.id,
    staff_id: salon.employeeStaffId,
    service_id: salon.serviceId,
  },
  salon_hours: {
    salon_id: salon.id,
    weekday: 2,
    opens_at: "09:00",
    closes_at: "19:00",
  },
  staff_hours: {
    salon_id: salon.id,
    staff_id: salon.ownerStaffId,
    weekday: 2,
    is_off: true,
  },
  breaks: {
    salon_id: salon.id,
    weekday: 2,
    starts_at: "13:00",
    ends_at: "14:00",
  },
  time_off: {
    salon_id: salon.id,
    starts_at: "2031-01-01T00:00:00Z",
    ends_at: "2031-01-02T00:00:00Z",
  },
});

const changes: Record<string, object> = {
  staff: { name: "Değişti" },
  services: { price: 1 },
  salon_hours: { opens_at: "10:00" },
  staff_hours: { is_off: false, opens_at: "10:00", closes_at: "11:00" },
  breaks: { starts_at: "13:30" },
  time_off: { ends_at: "2030-01-03T00:00:00Z" },
};

async function snapshot(salonId: string) {
  const rows = await Promise.all(
    salonTables.map(async (table) => {
      const data = must(
        await admin.from(table).select("*").eq("salon_id", salonId),
      ) as object[];
      return [table, data.map((r) => JSON.stringify(r)).sort()];
    }),
  );
  const salon = must(await admin.from("salons").select("*").eq("id", salonId));
  return { salon, rows };
}

/** Tries every kind of write on every table of a salon. */
async function attemptAllWrites(user: TestUser, salon: TestSalon) {
  const rows = newRows(salon);
  await user.client.from("salons").update({ name: "X" }).eq("id", salon.id);
  await user.client.from("salons").delete().eq("id", salon.id);
  await Promise.all(
    salonTables.map(async (table) => {
      const { error } = await user.client.from(table).insert(rows[table]);
      expect(error?.code, `insert into ${table}`).toBe("42501");
      if (changes[table]) {
        await user.client
          .from(table)
          .update(changes[table])
          .eq("salon_id", salon.id);
      }
      await user.client.from(table).delete().eq("salon_id", salon.id);
    }),
  );
}

beforeAll(async () => {
  [ownerA, employeeA, ownerB, employeeB] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
  ]);
  [salonA, salonB] = await Promise.all([
    createSalon(salonIds, ownerA.id, employeeA.id),
    createSalon(salonIds, ownerB.id, employeeB.id),
  ]);
});

afterAll(() => cleanUp(salonIds, userIds));

describe("salons are isolated", () => {
  test.each(["owner", "employee"])(
    "%s reads own salon and nothing from any other salon",
    async (role) => {
      const user = role === "owner" ? ownerA : employeeA;
      const salons = must(await user.client.from("salons").select("id"));
      expect(salons).toEqual([{ id: salonA.id }]);
      await Promise.all(
        salonTables.map(async (table) => {
          const rows = must(await user.client.from(table).select("salon_id"));
          expect(rows.length, table).toBeGreaterThan(0);
          expect(
            rows.every((r) => r.salon_id === salonA.id),
            table,
          ).toBe(true);
        }),
      );
    },
  );

  test("owner cannot change another salon", async () => {
    const before = await snapshot(salonB.id);
    await attemptAllWrites(ownerA, salonB);
    expect(await snapshot(salonB.id)).toEqual(before);
  });

  test("a visitor reads no table directly", async () => {
    for (const table of ["salons", "site_admins", ...salonTables]) {
      const { data, error } = await visitor.from(table).select("*");
      expect(data, table).toBeNull();
      expect(error?.code, table).toBe("42501");
    }
  });

  test("a row cannot mix two salons, even from the server", async () => {
    const { error } = await admin.from("staff_services").insert({
      salon_id: salonA.id,
      staff_id: salonA.employeeStaffId,
      service_id: salonB.serviceId,
    });
    expect(error?.code).toBe("23503");
  });
});

describe("roles", () => {
  test("employee cannot write anything in own salon", async () => {
    const before = await snapshot(salonA.id);
    await attemptAllWrites(employeeA, salonA);
    expect(await snapshot(salonA.id)).toEqual(before);
  });

  test("owner can write in own salon", async () => {
    const rows = newRows(salonB);
    for (const table of salonTables) {
      const { error } = await ownerB.client.from(table).insert(rows[table]);
      expect(error, `insert into ${table}`).toBeNull();
      if (changes[table]) {
        const updated = must(
          await ownerB.client
            .from(table)
            .update(changes[table])
            .eq("salon_id", salonB.id)
            .eq(...firstRowFilter(table))
            .select(),
        );
        expect(updated.length, `update ${table}`).toBeGreaterThan(0);
      }
    }
  });

  test.each([
    ["salons", { subscription_active: false }],
    ["salons", { slug: "baska-adres" }],
    ["staff", { role: "owner" }],
    ["staff", { user_id: null }],
    ["staff", { salon_id: randomUUID() }],
  ])("owner cannot change protected columns: %s %o", async (table, change) => {
    const { error } = await ownerA.client
      .from(table)
      .update(change)
      .eq(table === "salons" ? "id" : "salon_id", salonA.id);
    expect(error?.code).toBe("42501");
  });

  test("nobody can make themselves a site administrator", async () => {
    const { error } = await ownerA.client
      .from("site_admins")
      .insert({ user_id: ownerA.id });
    expect(error?.code).toBe("42501");
  });

  test("a deactivated employee loses access", async () => {
    const setActive = (is_active: boolean) =>
      admin
        .from("staff")
        .update({ is_active })
        .eq("id", salonB.employeeStaffId)
        .select();
    must(await setActive(false));
    expect(must(await employeeB.client.from("salons").select("id"))).toEqual([]);
    must(await setActive(true));
    expect(must(await employeeB.client.from("salons").select("id"))).toEqual([
      { id: salonB.id },
    ]);
  });
});

/** Points updates at a row that exists from setup. */
function firstRowFilter(table: string): [string, string | number] {
  if (table === "staff") return ["id", salonB.employeeStaffId];
  if (table === "services") return ["id", salonB.serviceId];
  if (table === "time_off") return ["starts_at", "2030-01-01T00:00:00Z"];
  return ["weekday", 1];
}

describe("salon address", () => {
  test.each(["panel", "yonetim", "api", "Büyük Harf", "bosluk var", "-tire", "ab"])(
    "%s is rejected",
    async (slug) => {
      const { data, error } = await admin
        .from("salons")
        .insert({ slug, name: "Test Salonu" })
        .select("id");
      salonIds.push(...(data ?? []).map((s) => s.id as string));
      expect(error?.code).toBe("23514");
    },
  );
});
