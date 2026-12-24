import { describe, expect, test } from "vitest";
import { addBreak, addTimeOff, loadHoursSettings, removeHoursEntries, saveWeek } from "@/lib/hours-settings";
import { saveStaffDetails, saveStaffServices, setStaffActive } from "@/lib/team-settings";
import { admin, must } from "./helpers";
import { as, free, MONDAY, now, ok, open, owner, salon, TUESDAY, week, setUpSettingsSalon } from "./settings-salon";

setUpSettingsSalon({ everyone: false });

describe("free times follow the settings", () => {
  test("salon hours, including a day that was closed", async () => {
    expect(await free(null, TUESDAY)).toEqual([]);
    const plan = week(
      { 1: open("12:00", "15:00"), 2: open("10:00", "11:00"), 3: open("22:00", "00:00") },
      { mode: "off" },
    );
    expect(await saveWeek(as(owner), null, plan)).toEqual(ok);
    expect(await free(null)).toEqual(["12:00", "12:30", "14:00", "14:30"]);
    expect(await free(null, TUESDAY)).toEqual(["10:00", "10:30"]);
    expect((await loadHoursSettings(owner.client, salon.id, null)).week).toEqual(
      plan,
    );
  });

  test("a person's own hours win over the salon's, and can be undone", async () => {
    const id = salon.ownerStaffId;
    const own = week(
      { 1: open("16:00", "17:00"), 2: { mode: "off" } },
      { mode: "default" },
    );
    expect(await saveWeek(as(owner), id, own)).toEqual(ok);
    expect(await free(id)).toEqual(["16:00", "16:30"]);
    expect((await loadHoursSettings(owner.client, salon.id, id)).week).toEqual(
      own,
    );
    expect(await saveWeek(as(owner), id, week({}, { mode: "default" }))).toEqual(
      ok,
    );
    expect(await free(id)).toHaveLength(18);
  });

  test("breaks for one person or the salon, added and removed", async () => {
    const id = salon.ownerStaffId;
    expect(
      await addBreak(as(owner), id, { weekdays: [1, 2], from: "10:00", to: "11:00" }),
    ).toEqual(ok);
    expect(await free(id)).not.toContain("10:30");
    const { breaks } = await loadHoursSettings(owner.client, salon.id, id);
    expect(breaks).toMatchObject([
      { weekdays: [1, 2], from: "10:00", to: "11:00" },
    ]);
    expect(await removeHoursEntries(as(owner), "breaks", breaks[0].ids)).toEqual(
      ok,
    );
    expect(await free(id)).toContain("10:30");

    const shared = await loadHoursSettings(owner.client, salon.id, null);
    await removeHoursEntries(as(owner), "breaks", shared.breaks[0].ids);
    expect(await free(id)).toContain("13:00");
  });

  test("leave covers whole days and reports appointments already there", async () => {
    must(
      await admin
        .from("appointments")
        .insert({
          salon_id: salon.id,
          staff_id: salon.ownerStaffId,
          service_id: salon.serviceId,
          starts_at: `${MONDAY}T10:00:00+03:00`,
          customer_name: "Ayşe Deneme",
        })
        .select(),
    );
    const id = salon.ownerStaffId;
    expect(
      await addTimeOff(as(owner), id, { firstDay: "2030-06-02", lastDay: MONDAY }, now),
    ).toEqual({ ok: true, affected: 1 });
    expect(await free(id)).toEqual([]);
    expect((await free(id, "2030-06-10")).length).toBeGreaterThan(0);
    const { timeOff } = await loadHoursSettings(owner.client, salon.id, id, now);
    expect(timeOff).toMatchObject([
      { firstDay: "2030-06-02", lastDay: MONDAY },
    ]);
    expect(
      await removeHoursEntries(as(owner), "time_off", [timeOff[0].id]),
    ).toEqual(ok);
    expect(await free(id)).toContain("11:00");

    // A holiday for the whole salon.
    expect(
      await addTimeOff(as(owner), null, { firstDay: MONDAY, lastDay: MONDAY }, now),
    ).toEqual({ ok: true, affected: 1 });
    expect(await free(null)).toEqual([]);
  });

  test("who performs what, who takes appointments and who has left", async () => {
    const id = salon.employeeStaffId;
    await saveWeek(as(owner), id, week({}, { mode: "default" }));
    expect(await free(id)).toEqual([]);
    expect(await saveStaffServices(as(owner), id, [salon.serviceId])).toEqual(ok);
    expect(await free(id)).toHaveLength(18);

    const details = { name: "Yeni Ad", isBookable: false };
    expect(await saveStaffDetails(as(owner), id, details)).toEqual(ok);
    expect(await free(id)).toEqual([]);
    await saveStaffDetails(as(owner), id, { ...details, isBookable: true });
    expect(await setStaffActive(as(owner), id, false, now)).toEqual({
      ok: true,
      affected: 0,
    });
    expect(await free(id)).toEqual([]);
    expect(await setStaffActive(as(owner), id, true, now)).toEqual(ok);
    expect(await free(id)).toHaveLength(18);
    expect(await saveStaffServices(as(owner), id, [])).toEqual(ok);
    expect(await free(id)).toEqual([]);
  });
});
