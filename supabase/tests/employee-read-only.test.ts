import { afterAll, beforeAll, expect, test } from "vitest";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  must,
  type TestSalon,
  type TestUser,
} from "./helpers";

// Asks the API which tables and functions exist, so anything added later is
// covered without touching this file.

type Schema = {
  definitions: Record<string, { properties: Record<string, object> }>;
  paths: Record<
    string,
    {
      post?: {
        parameters?: {
          schema?: { properties?: Record<string, { format?: string }> };
        }[];
      };
    }
  >;
};

const salonIds: string[] = [];
const userIds: string[] = [];
let salon: TestSalon;
let employee: TestUser;
let schema: Schema;

beforeAll(async () => {
  const [owner, created, response] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/`, {
      headers: { apikey: process.env.SUPABASE_SECRET_KEY! },
    }),
  ]);
  employee = created;
  schema = (await response.json()) as Schema;
  salon = await createSalon(salonIds, owner.id, employee.id);

  // One appointment that belongs to the employee, with a phone number.
  const appointment = must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.employeeStaffId,
        service_id: salon.serviceId,
        starts_at: "2030-01-07T07:00:00Z",
        customer_name: "Test Müşteri",
      })
      .select("id")
      .single(),
  );
  must(
    await admin
      .from("appointment_contacts")
      .insert({
        appointment_id: appointment.id,
        salon_id: salon.id,
        phone: "+905000000003",
      })
      .select(),
  );
  must(
    await admin
      .from("sms_usage")
      .insert({ salon_id: salon.id, day: "2030-01-07", kind: "team", sent: 1 })
      .select(),
  );
});

afterAll(() => cleanUp(salonIds, userIds));

test("an employee cannot insert, change or delete a row in any table", async () => {
  const tables = Object.keys(schema.definitions);
  expect(tables).toEqual(
    expect.arrayContaining([
      "salons",
      "staff",
      "appointments",
      "panel_accounts",
    ]),
  );

  await Promise.all(
    tables.map(async (table) => {
      const columns = Object.keys(schema.definitions[table].properties);
      const insert = await employee.client
        .from(table)
        .insert(columns.includes("salon_id") ? { salon_id: salon.id } : {});
      expect(insert.error?.code, `insert ${table}`).toBe("42501");

      const key = columns.includes("salon_id")
        ? "salon_id"
        : table === "salons"
          ? "id"
          : null;
      if (!key) {
        // Not salon data: the employee must have no write rights at all.
        const column = columns[0];
        const [update, remove] = await Promise.all([
          employee.client
            .from(table)
            .update({ [column]: null })
            .is(column, null),
          employee.client.from(table).delete().is(column, null),
        ]);
        expect(update.error?.code, `update ${table}`).toBe("42501");
        expect(remove.error?.code, `delete ${table}`).toBe("42501");
        return;
      }

      const rows = must(
        await admin.from(table).select("*").eq(key, salon.id),
      ) as Record<string, unknown>[];
      expect(rows.length, `${table} has a row to attack`).toBeGreaterThan(0);

      // Writing back the same value would still count as a change if allowed.
      for (const column of columns) {
        const { count } = await employee.client
          .from(table)
          .update({ [column]: rows[0][column] }, { count: "exact" })
          .eq(key, salon.id);
        expect(count ?? 0, `update ${table}.${column}`).toBe(0);
      }
      const { count } = await employee.client
        .from(table)
        .delete({ count: "exact" })
        .eq(key, salon.id);
      expect(count ?? 0, `delete ${table}`).toBe(0);
      expect(
        must(await admin.from(table).select("*").eq(key, salon.id)),
        table,
      ).toHaveLength(rows.length);
    }),
  );
});

test("an employee cannot call any database function", async () => {
  const functions = Object.keys(schema.paths).filter((path) =>
    path.startsWith("/rpc/"),
  );
  expect(functions.length).toBeGreaterThan(0);
  await Promise.all(
    functions.map(async (path) => {
      const parameters =
        schema.paths[path].post?.parameters?.find((p) => p.schema?.properties)
          ?.schema?.properties ?? {};
      const values = Object.fromEntries(
        Object.entries(parameters).map(([name, { format }]) => [
          name,
          format === "uuid"
            ? salon.id
            : format?.endsWith("[]")
              ? [salon.id]
              : format?.startsWith("timestamp")
                ? "2030-01-07T08:00:00Z"
                : format === "date"
                  ? "2030-01-07"
                  : format?.startsWith("int")
                    ? 1
                    : "x",
        ]),
      );
      const { error } = await employee.client.rpc(
        path.replace("/rpc/", ""),
        values,
      );
      expect(error?.code, path).toBe("42501");
    }),
  );
});
