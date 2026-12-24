import { afterAll, beforeAll, expect, test } from "vitest";
import { createAppointment } from "@/lib/create-appointment";
import { findFreeSlots } from "@/lib/find-free-slots";
import { loadSalonPage } from "@/lib/salon-page";
import {
  loadServices,
  saveService,
  setServiceActive,
  type ServiceInput,
} from "@/lib/service-settings";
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

const MONDAY = "2030-06-03";
const now = new Date("2030-06-01T09:00:00Z");
const salonIds: string[] = [];
const userIds: string[] = [];
let owner: TestUser, employee: TestUser, otherOwner: TestUser;
let salon: TestSalon, otherSalon: TestSalon;
let slug: string;

const form = (extra: Partial<ServiceInput> = {}): ServiceInput => ({
  name: "Sakal",
  duration: "45",
  price: "1.250,50",
  ...extra,
});
const publicServices = async () => {
  const page = await loadSalonPage(admin, slug);
  return page.status === "open" ? page.salon.services : [];
};
const find = async (name: string) =>
  (await loadServices(owner.client, salon.id)).find((s) => s.name === name)!;

beforeAll(async () => {
  [owner, employee, otherOwner] = await Promise.all([
    createUser(userIds),
    createUser(userIds),
    createUser(userIds),
  ]);
  [salon, otherSalon] = await Promise.all([
    createSalon(salonIds, owner.id, employee.id),
    createSalon(salonIds, otherOwner.id, employee.id),
  ]);
  slug = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  ).slug;
});
afterAll(() => cleanUp(salonIds, userIds));

test("a price or duration change leaves existing appointments alone", async () => {
  const booking = {
    salonSlug: slug,
    serviceId: salon.serviceId,
    staffId: salon.ownerStaffId,
    customerName: "Ayşe Deneme",
    phone: "05000000051",
  };
  const at = (time: string) =>
    new Date(`${MONDAY}T${time}:00+03:00`).toISOString();
  const stored = async (time: string) =>
    must(
      await admin
        .from("appointments")
        .select("price, duration_minutes, ends_at")
        .eq("salon_id", salon.id)
        .eq("starts_at", at(time))
        .single(),
    );
  expect(
    (await createAppointment(admin, { ...booking, startsAt: at("10:00") }, now))
      .ok,
  ).toBe(true);
  const before = await stored("10:00");
  expect(before).toMatchObject({ price: 300, duration_minutes: 30 });

  expect(
    await saveService(
      owner.client,
      salon.serviceId,
      form({ name: "Saç", duration: "60", price: "400" }),
    ),
  ).toEqual({ ok: true });
  expect(await stored("10:00")).toEqual(before);

  // New bookings use the new values, and so do the free times.
  const free = await findFreeSlots(admin, {
    salonId: salon.id,
    serviceId: salon.serviceId,
    staffId: null,
    date: MONDAY,
    now,
  });
  const starts = free.map((slot) => slot.startsAt);
  expect(starts).not.toContain(at("09:30"));
  expect(starts).toContain(at("10:30"));
  expect(
    (await createAppointment(admin, { ...booking, startsAt: at("10:30") }, now))
      .ok,
  ).toBe(true);
  expect(await stored("10:30")).toMatchObject({
    price: 400,
    duration_minutes: 60,
  });
});

test("a new service reaches customers at once; removing hides it", async () => {
  expect(await saveService(owner.client, null, form())).toEqual({ ok: true });
  const added = await find("Sakal");
  expect(added).toMatchObject({
    durationMinutes: 45,
    price: 1250.5,
    isActive: true,
    hasStaff: true,
  });
  expect((await publicServices()).map((s) => s.name)).toContain("Sakal");
  expect(await saveService(owner.client, null, form({ name: "SAKAL" }))).toEqual(
    { ok: false, error: "duplicate_name" },
  );

  expect(await setServiceActive(owner.client, added.id, false)).toEqual({
    ok: true,
  });
  expect((await publicServices()).map((s) => s.name)).not.toContain("Sakal");
  expect((await find("Sakal")).isActive).toBe(false);

  // The name is free again, but then the old one cannot come back beside it.
  expect(await saveService(owner.client, null, form())).toEqual({ ok: true });
  expect(await setServiceActive(owner.client, added.id, true)).toEqual({
    ok: false,
    error: "duplicate_name",
  });
});

test.each<[Partial<ServiceInput>, string]>([
  [{ name: " " }, "invalid_name"],
  [{ duration: "0" }, "invalid_duration"],
  [{ duration: "32" }, "invalid_duration"],
  [{ duration: "725" }, "invalid_duration"],
  [{ duration: "otuz" }, "invalid_duration"],
  [{ price: "-1" }, "invalid_price"],
  [{ price: "" }, "invalid_price"],
])("refuses %o", async (extra, error) => {
  expect(
    await saveService(owner.client, null, form({ name: "Geçersiz", ...extra })),
  ).toEqual({ ok: false, error });
});

test("nobody else can change the salon's services", async () => {
  const before = await loadServices(owner.client, salon.id);
  const attempt = form({ name: "Sızma" });
  for (const client of [employee.client, visitor]) {
    for (const id of [null, salon.serviceId]) {
      expect(await saveService(client, id, attempt)).toEqual({
        ok: false,
        error: "not_allowed",
      });
    }
    expect(await setServiceActive(client, salon.serviceId, false)).toEqual({
      ok: false,
      error: "not_allowed",
    });
  }
  for (const result of [
    await saveService(otherOwner.client, salon.serviceId, attempt),
    await setServiceActive(otherOwner.client, salon.serviceId, false),
  ]) {
    expect(result).toEqual({ ok: false, error: "changed" });
  }
  expect(await loadServices(owner.client, salon.id)).toEqual(before);
  expect(await loadServices(otherOwner.client, otherSalon.id)).toHaveLength(1);
});
