// Shared by the settings tests.
import { randomInt } from "node:crypto";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { findFreeSlots } from "@/lib/find-free-slots";
import type { DayHours } from "@/lib/hours-settings";
import type { OwnerClients } from "@/lib/owner-schedule";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  createUserId,
  must,
  visitor,
  type TestSalon,
  type TestUser,
} from "./helpers";

export const now = new Date("2030-06-01T09:00:00Z"); // a Saturday
export const [MONDAY, TUESDAY] = ["2030-06-03", "2030-06-04"];
const salonIds: string[] = [];
const phones: string[] = [];
const userIds: string[] = [];
export let owner: TestUser, employee: TestUser, otherOwner: TestUser;
export let salon: TestSalon;

export const as = (user: TestUser): OwnerClients => ({
  session: user.client,
  db: admin,
});
export const ok = { ok: true };
export const refused = (error: string) => ({ ok: false, error });
export const week = (days: Record<number, DayHours>, rest: DayHours): DayHours[] =>
  [1, 2, 3, 4, 5, 6, 7].map((day) => days[day] ?? rest);
export const open = (from: string, to: string): DayHours => ({ mode: "open", from, to });

export async function free(staffId: string | null, date = MONDAY) {
  const slots = await findFreeSlots(admin, {
    salonId: salon.id,
    serviceId: salon.serviceId,
    staffId,
    date,
    now,
  });
  return slots.map((slot) =>
    new Date(slot.startsAt).toLocaleTimeString("tr-TR", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
}

/**
 * Sets the salon up and cleans it away again. Without `everyone` only the
 * owner is really signed in.
 */
export function setUpSettingsSalon({ everyone }: { everyone: boolean }) {
  beforeAll(async () => {
    const other = async () =>
      everyone
        ? createUser(userIds)
        : { id: await createUserId(userIds), client: visitor };
    [owner, employee, otherOwner] = await Promise.all([
      createUser(userIds),
      other(),
      other(),
    ]);
    await createSalon(salonIds, otherOwner.id, employee.id);
  });
  // A fresh salon each time: Monday 09:00-19:00, break 13:00-14:00, only the
  // owner performs the service, the employee is off on Mondays.
  beforeEach(async () => {
    if (salon) {
      must(
        await admin
          .from("staff")
          .update({ user_id: null })
          .eq("salon_id", salon.id)
          .select(),
      );
    }
    salon = await createSalon(salonIds, owner.id, employee.id);
  });
  afterAll(async () => {
    const staffUsers = must(
      await admin.from("staff").select("user_id").in("salon_id", salonIds),
    ).flatMap((s) => (s.user_id ? [s.user_id as string] : []));
    const accounts = phones.length
      ? must(
          await admin
            .from("panel_accounts")
            .select("user_id")
            .in("phone", phones),
        ).map((a) => a.user_id as string)
      : [];
    await cleanUp(salonIds, [
      ...new Set([...userIds, ...staffUsers, ...accounts]),
    ]);
  });
}

export function newPhone() {
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  phones.push(phone);
  return phone;
}
