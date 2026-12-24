import { afterAll, beforeAll, expect, test } from "vitest";
import { loadSalonPage } from "@/lib/salon-page";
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
      services: [
        { id: salon.serviceId, name: "Saç", durationMinutes: 30, price: 300 },
      ],
      staff: [
        { id: salon.employeeStaffId, name: "Çalışan", serviceIds: [] },
        {
          id: salon.ownerStaffId,
          name: "Sahip",
          serviceIds: [salon.serviceId],
        },
      ],
      openWeekdays: [1],
    },
  });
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
  });
});
