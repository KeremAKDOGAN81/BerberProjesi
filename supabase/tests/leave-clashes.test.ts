import { expect, test } from "vitest";
import { addTimeOff } from "@/lib/hours-settings";
import { cancelAppointments, loadLeaveClashes } from "@/lib/leave-clashes";
import { setStaffActive } from "@/lib/team-settings";
import { admin, must, visitor } from "./helpers";
import {
  as,
  employee,
  MONDAY,
  now,
  otherOwner,
  owner,
  refused,
  salon,
  setUpSettingsSalon,
  TUESDAY,
} from "./settings-salon";

setUpSettingsSalon({ everyone: true });

async function appointment(staffId: string, day: string, extra: object = {}) {
  const [name, time] = [`${day} ${staffId.slice(0, 4)}`, `${day}T10:00:00`];
  const { id } = must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: staffId,
        service_id: salon.serviceId,
        starts_at: `${time}+03:00`,
        customer_name: name,
        ...extra,
      })
      .select("id")
      .single(),
  );
  return id as string;
}
const clashes = async (session = owner.client) =>
  (await loadLeaveClashes(session, salon.id, now)).entries.map((e) => e.id);
const status = async (id: string) =>
  must(await admin.from("appointments").select("status").eq("id", id).single())
    .status;

test("lists what is left standing by leave, a holiday and a leaver", async () => {
  const { ownerStaffId: boss, employeeStaffId: helper } = salon;
  const [bossMonday, helperMonday, bossTuesday, helperLater] =
    await Promise.all([
      appointment(boss, MONDAY),
      appointment(helper, MONDAY),
      appointment(boss, TUESDAY),
      appointment(helper, "2030-06-20"),
      appointment(boss, MONDAY, {
        starts_at: `${MONDAY}T12:00:00+03:00`,
        status: "cancelled",
      }),
      // Before now, on a day that is off.
      appointment(boss, "2030-05-31"),
    ]);
  expect(await clashes()).toEqual([]);

  const day = (date: string) => ({ firstDay: date, lastDay: date });
  await addTimeOff(as(owner), boss, day(MONDAY), now);
  expect(await clashes()).toEqual([bossMonday]);
  await addTimeOff(as(owner), null, day(TUESDAY), now);
  expect(await clashes()).toEqual([bossMonday, bossTuesday]);
  await setStaffActive(as(owner), helper, false, now);
  const all = await clashes();
  expect(new Set(all)).toEqual(
    new Set([bossMonday, helperMonday, bossTuesday, helperLater]),
  );
  // In order of time.
  expect(all.slice(2)).toEqual([bossTuesday, helperLater]);
  expect(await clashes(otherOwner.client)).toEqual([]);
});

test("only the owner cancels them, and only what is still to come", async () => {
  const mine = [
    await appointment(salon.ownerStaffId, MONDAY),
    await appointment(salon.ownerStaffId, TUESDAY),
  ];
  const past = await appointment(salon.ownerStaffId, "2030-05-31");
  const ids = [...mine, past];
  for (const session of [employee.client, visitor]) {
    expect(await cancelAppointments({ session, db: admin }, ids, now)).toEqual(
      refused("not_allowed"),
    );
  }
  expect(await cancelAppointments(as(otherOwner), ids, now)).toEqual(
    refused("changed"),
  );
  expect(await cancelAppointments(as(owner), ["x"], now)).toEqual(
    refused("invalid_request"),
  );
  expect(await status(mine[0])).toBe("booked");

  const result = await cancelAppointments(as(owner), ids, now);
  expect(result.ok && new Set(result.ids)).toEqual(new Set(mine));
  expect(await status(mine[1])).toBe("cancelled");
  expect(await status(past)).toBe("booked");
});
