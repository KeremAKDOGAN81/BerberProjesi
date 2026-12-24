import { expect, test } from "vitest";
import { addBreak, addTimeOff, loadHoursSettings, removeHoursEntries, saveWeek } from "@/lib/hours-settings";
import { loadPanelSession } from "@/lib/panel-session";
import { loadSalonPage } from "@/lib/salon-page";
import { addStaff, loadLoginPhone, loadTeam, saveLoginPhone, saveStaffDetails, saveStaffServices, setStaffActive } from "@/lib/team-settings";
import { admin, must, visitor } from "./helpers";
import { as, employee, free, MONDAY, newPhone, now, ok, open, otherOwner, owner, refused, salon, TUESDAY, week, setUpSettingsSalon } from "./settings-salon";

setUpSettingsSalon({ everyone: true });

test("a new employee is bookable at once and can sign in by phone", async () => {
  const phone = newPhone();
  const result = await addStaff(as(owner), { name: "Yeni Çalışan", phone });
  expect(result).toMatchObject({ ok: true });
  const id = (result as { id: string }).id;
  expect(await free(id)).toHaveLength(18);
  expect(await loadLoginPhone(as(owner), id)).toBe(phone);
  const slug = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  ).slug;
  expect(JSON.stringify(await loadSalonPage(admin, slug))).not.toContain(phone);

  // The same number cannot open two people's panels.
  expect(await addStaff(as(owner), { name: "Kopya", phone })).toEqual(
    refused("phone_in_use"),
  );
  expect((await loadTeam(owner.client, salon.id)).map((s) => s.name)).not.toContain(
    "Kopya",
  );
  expect(await saveLoginPhone(as(owner), id, "")).toEqual(ok);
  expect(await loadLoginPhone(as(owner), id)).toBeNull();
});

test("taking access away stops an open session", async () => {
  expect((await loadPanelSession(employee.client))?.member).not.toBeNull();
  await admin
    .from("staff")
    .update({ is_active: false })
    .eq("user_id", employee.id)
    .neq("salon_id", salon.id);
  await saveLoginPhone(as(owner), salon.employeeStaffId, "");
  expect((await loadPanelSession(employee.client))?.member).toBeNull();
});

test("an owner cannot take over a login from another salon", async () => {
  const phone = newPhone();
  const added = await addStaff(as(otherOwner), { name: "Komşu", phone });
  expect(added.ok).toBe(true);
  expect(
    await saveLoginPhone(as(owner), salon.employeeStaffId, phone),
  ).toEqual(refused("phone_in_use"));
});

test("owners cannot lock themselves out", async () => {
  const id = salon.ownerStaffId;
  expect(await setStaffActive(as(owner), id, false, now)).toEqual(
    refused("invalid_request"),
  );
  expect(await saveLoginPhone(as(owner), id, "")).toEqual(
    refused("invalid_request"),
  );
});

test("wrong input is refused", async () => {
  const clients = as(owner);
  const bad = open("10:00", "09:00");
  expect(await saveWeek(clients, null, week({ 1: bad }, { mode: "off" }))).toEqual(
    refused("invalid_time"),
  );
  expect(await saveWeek(clients, null, week({}, { mode: "default" }))).toEqual(
    refused("invalid_request"),
  );
  const lunch = { from: "12:00", to: "13:00" };
  expect(await addBreak(clients, null, { ...lunch, weekdays: [] })).toEqual(
    refused("invalid_days"),
  );
  expect(
    await addBreak(clients, null, { weekdays: [1], from: "13:00", to: "13:00" }),
  ).toEqual(refused("invalid_time"));
  for (const [firstDay, lastDay] of [
    ["2030-05-31", MONDAY],
    [TUESDAY, MONDAY],
    ["", ""],
  ]) {
    expect(await addTimeOff(clients, null, { firstDay, lastDay }, now)).toEqual(
      refused("invalid_date"),
    );
  }
  expect(await addStaff(clients, { name: "A", phone: "" })).toEqual(
    refused("invalid_name"),
  );
  expect(await addStaff(clients, { name: "Ayşe", phone: "123" })).toEqual(
    refused("invalid_phone"),
  );
});

test("nobody else can change the team or the hours", async () => {
  const id = salon.ownerStaffId;
  const closed = week({}, { mode: "off" });
  const before = [
    await loadTeam(owner.client, salon.id),
    await loadHoursSettings(owner.client, salon.id, null),
    await loadHoursSettings(owner.client, salon.id, id),
  ];
  const breakIds = (before[1] as { breaks: { ids: string[] }[] }).breaks[0].ids;
  const days = { firstDay: MONDAY, lastDay: MONDAY };
  const lunch = { weekdays: [1], from: "10:00", to: "11:00" };

  for (const session of [employee.client, visitor]) {
    const clients = { session, db: admin };
    for (const result of await Promise.all([
      saveWeek(clients, null, closed),
      saveWeek(clients, id, closed),
      addBreak(clients, null, lunch),
      addTimeOff(clients, null, days, now),
      removeHoursEntries(clients, "breaks", breakIds),
      addStaff(clients, { name: "Sızma", phone: "" }),
      saveStaffDetails(clients, id, { name: "Sızma", isBookable: false }),
      saveStaffServices(clients, id, []),
      setStaffActive(clients, id, false),
      saveLoginPhone(clients, id, ""),
    ])) {
      expect(result).toEqual(refused("not_allowed"));
    }
    expect(await loadLoginPhone(clients, id)).toBeNull();
  }
  const stranger = as(otherOwner);
  for (const result of await Promise.all([
    saveWeek(stranger, id, closed),
    addBreak(stranger, id, lunch),
    addTimeOff(stranger, id, days, now),
    removeHoursEntries(stranger, "breaks", breakIds),
    saveStaffDetails(stranger, id, { name: "Sızma", isBookable: false }),
    saveStaffServices(stranger, id, []),
    setStaffActive(stranger, id, false),
    saveLoginPhone(stranger, id, ""),
  ])) {
    expect(result).toEqual(refused("changed"));
  }
  expect([
    await loadTeam(owner.client, salon.id),
    await loadHoursSettings(owner.client, salon.id, null),
    await loadHoursSettings(owner.client, salon.id, id),
  ]).toEqual(before);
});
