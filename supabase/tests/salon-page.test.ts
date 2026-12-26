import { afterAll, beforeAll, expect, test } from "vitest";
import { findNextFreeTimes } from "@/lib/next-free-times";
import { loadListedSalons, loadSalonPage } from "@/lib/salon-page";
import {
  admin,
  cleanUp,
  createSalon,
  createUserId,
  must,
  type TestSalon,
} from "./helpers";

const salonIds: string[] = [];
const userIds: string[] = [];
let salon: TestSalon;
let slug: string;

beforeAll(async () => {
  const [owner, employee] = await Promise.all([
    createUserId(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, owner, employee);
  slug = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  ).slug;
});
afterAll(() => cleanUp(salonIds, userIds));

test("shows only services someone performs, and no private fields", async () => {
  must(
    await admin
      .from("services")
      .insert({
        salon_id: salon.id,
        name: "Kimse yapmıyor",
        duration_minutes: 30,
        price: 1,
      })
      .select(),
  );
  // Exact match: any extra field, such as a login id or role, fails here.
  expect(await loadSalonPage(admin, slug)).toEqual({
    status: "open",
    salon: {
      name: "Test Salonu",
      contact: { phone: null, address: null, instagram: null },
      services: [
        { id: salon.serviceId, name: "Saç", durationMinutes: 30, price: 300 },
      ],
      staff: [
        {
          id: salon.ownerStaffId,
          name: "Sahip",
          serviceIds: [salon.serviceId],
        },
        { id: salon.employeeStaffId, name: "Çalışan", serviceIds: [] },
      ],
      openWeekdays: [1],
      hours: [{ weekday: 1, from: "09:00", to: "19:00" }],
    },
  });
});

test("finds everyone's next free time, skipping closed days and taken hours", async () => {
  const page = await loadSalonPage(admin, slug);
  if (page.status !== "open") throw new Error("Salon should be open");
  const next = () =>
    findNextFreeTimes(
      admin,
      slug,
      page.salon,
      new Date("2030-06-01T09:00:00Z"),
    );
  const owner = salon.ownerStaffId;
  // From Saturday to Monday 09:00 in Istanbul.
  // The employee performs nothing, so has no time to offer.
  expect(await next()).toEqual({ [owner]: "2030-06-03T06:00:00.000Z" });
  must(
    await admin
      .from("appointments")
      .insert({
        salon_id: salon.id,
        staff_id: salon.ownerStaffId,
        service_id: salon.serviceId,
        starts_at: "2030-06-03T06:00:00Z",
        customer_name: "Ayşe Deneme",
      })
      .select("id"),
  );
  expect(await next()).toEqual({ [owner]: "2030-06-03T06:30:00.000Z" });
});

test("unknown and closed salons are told apart", async () => {
  expect(await loadSalonPage(admin, "boyle-bir-salon-yok")).toEqual({
    status: "not_found",
  });
  expect(await loadSalonPage(admin, "Geçersiz/Adres")).toEqual({
    status: "not_found",
  });
  must(
    await admin
      .from("salons")
      .update({ subscription_active: false })
      .eq("id", salon.id)
      .select(),
  );
  expect(await loadSalonPage(admin, slug)).toEqual({
    status: "closed",
    name: "Test Salonu",
    contact: { phone: null, address: null, instagram: null },
  });
});

test("search engines hear of open salons with an address only", async () => {
  const change = async (values: object) =>
    must(await admin.from("salons").update(values).eq("id", salon.id).select());
  const isListed = async () => (await loadListedSalons(admin)).includes(slug);
  expect(await isListed()).toBe(false);
  await change({
    subscription_active: true,
    address: "Kültür Mahallesi, Deneme Caddesi No: 1",
  });
  expect(await isListed()).toBe(true);
  await change({ subscription_ends_on: "2020-01-01" });
  expect(await isListed()).toBe(false);
});
