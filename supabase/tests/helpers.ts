import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

/** Bypasses RLS. Used only to prepare, verify and clean up test data. */
export const admin = createClient(
  url,
  process.env.SUPABASE_SECRET_KEY!,
  options,
);

/** A visitor who is not signed in. */
export const newVisitor = () => createClient(url, publishableKey, options);
export const visitor = newVisitor();

export function must<R extends { data: unknown; error: unknown }>(result: R) {
  if (result.error) {
    throw new Error(`Setup failed: ${JSON.stringify(result.error)}`);
  }
  return result.data as NonNullable<Extract<R, { error: null }>["data"]>;
}

export type TestUser = { id: string; client: SupabaseClient };

async function createAccount(createdIds: string[]) {
  const email = `test-${randomUUID()}@example.com`;
  const password = randomUUID();
  const { user } = must(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  );
  createdIds.push(user!.id);
  return { id: user!.id, email, password };
}

/**
 * A user nobody signs in as. Supabase allows about 30 sign-ins in five
 * minutes, so tests that need no session should use this.
 */
export async function createUserId(createdIds: string[]): Promise<string> {
  return (await createAccount(createdIds)).id;
}

/** Creates a real login and returns a client that talks to the API as them. */
export async function createUser(createdIds: string[]): Promise<TestUser> {
  const { id, email, password } = await createAccount(createdIds);
  const client = createClient(url, publishableKey, options);
  must(await client.auth.signInWithPassword({ email, password }));
  return { id, client };
}

export type TestSalon = {
  id: string;
  ownerStaffId: string;
  employeeStaffId: string;
  serviceId: string;
};

/** Creates a salon with one row in every salon table. */
export async function createSalon(
  createdIds: string[],
  ownerUserId: string,
  employeeUserId: string,
): Promise<TestSalon> {
  const id = must(
    await admin
      .from("salons")
      .insert({ slug: `test-${randomUUID()}`, name: "Test Salonu" })
      .select("id")
      .single(),
  ).id as string;
  createdIds.push(id);

  const staff = must(
    await admin
      .from("staff")
      .insert([
        { salon_id: id, name: "Sahip", role: "owner", user_id: ownerUserId },
        {
          salon_id: id,
          name: "Çalışan",
          role: "employee",
          user_id: employeeUserId,
        },
      ])
      .select("id, role"),
  );
  const ownerStaffId = staff.find((s) => s.role === "owner")!.id as string;
  const employeeStaffId = staff.find((s) => s.role === "employee")!
    .id as string;

  const serviceId = must(
    await admin
      .from("services")
      .insert({ salon_id: id, name: "Saç", duration_minutes: 30, price: 300 })
      .select("id")
      .single(),
  ).id as string;

  const results = await Promise.all([
    admin.from("staff_services").insert({
      salon_id: id,
      staff_id: ownerStaffId,
      service_id: serviceId,
    }),
    admin
      .from("salon_hours")
      .insert({ salon_id: id, weekday: 1, opens_at: "09:00", closes_at: "19:00" }),
    admin
      .from("staff_hours")
      .insert({ salon_id: id, staff_id: employeeStaffId, weekday: 1, is_off: true }),
    admin
      .from("breaks")
      .insert({ salon_id: id, weekday: 1, starts_at: "13:00", ends_at: "14:00" }),
    admin.from("time_off").insert({
      salon_id: id,
      starts_at: "2030-01-01T00:00:00Z",
      ends_at: "2030-01-02T00:00:00Z",
    }),
  ]);
  for (const { error } of results) must({ data: true, error });

  return { id, ownerStaffId, employeeStaffId, serviceId };
}

/** Removes only what the test created. */
export async function cleanUp(salonIds: string[], userIds: string[]) {
  if (salonIds.length) {
    // Appointments block deleting their salon, so they go first.
    const appointments = await admin
      .from("appointments")
      .delete()
      .in("salon_id", salonIds);
    must({ data: true, error: appointments.error });
    const { error } = await admin.from("salons").delete().in("id", salonIds);
    must({ data: true, error });
  }
  for (const id of userIds) must(await admin.auth.admin.deleteUser(id));
}
