import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createAppointment } from "@/lib/create-appointment";
import { findFreeSlots } from "@/lib/find-free-slots";
import { addDays, istanbulDate } from "@/lib/istanbul-time";
import type { OwnerClients } from "@/lib/owner-schedule";
import { loadPanelSession } from "@/lib/panel-session";
import { loadSalonPage } from "@/lib/salon-page";
import {
  addSalon,
  loadSalons,
  saveOwnerPhone,
  setCustomerSms,
  setSubscription,
  setSubscriptionEnd,
} from "@/lib/site-admin";
import {
  admin,
  cleanUp,
  createSalon,
  createUser,
  createUserId,
  must,
  visitor,
  type TestSalon,
} from "./helpers";

const salonIds: string[] = [];
const userIds: string[] = [];
const phones: string[] = [];
let clients: OwnerClients;
let salon: TestSalon;

const newPhone = () => {
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  phones.push(phone);
  return phone;
};
const input = (extra = {}) => ({
  name: "Yeni  Salon",
  slug: `test-${randomUUID()}`,
  ownerName: "Yeni Sahip",
  phone: newPhone(),
  ...extra,
});
const refused = (error: string) => ({ ok: false, error });
async function add(extra = {}) {
  const values = input(extra);
  const result = await addSalon(clients, values);
  if (!result.ok) throw new Error(result.error);
  salonIds.push(result.id!);
  return { id: result.id!, ...values };
}
const find = async (id: string) =>
  (await loadSalons(clients))?.find((s) => s.id === id);

// The first test needs a plain salon owner, who then becomes an administrator.
beforeAll(async () => {
  const [user, other] = await Promise.all([
    createUser(userIds),
    createUserId(userIds),
  ]);
  clients = { session: user.client, db: admin };
  salon = await createSalon(salonIds, user.id, other);
});
afterAll(async () => {
  const accounts = must(
    await admin.from("panel_accounts").select("user_id").in("phone", phones),
  );
  await cleanUp(salonIds, [...userIds, ...accounts.map((a) => a.user_id)]);
});

test("only a site administrator may look or change anything", async () => {
  for (const asked of [clients, { session: visitor, db: admin }]) {
    expect(await loadSalons(asked)).toBeNull();
    expect(await addSalon(asked, input())).toEqual(refused("not_allowed"));
    expect(await setSubscription(asked, salon.id, false)).toEqual(
      refused("not_allowed"),
    );
    expect(await setSubscriptionEnd(asked, salon.id, null)).toEqual(
      refused("not_allowed"),
    );
    expect(await saveOwnerPhone(asked, salon.id, newPhone())).toEqual(
      refused("not_allowed"),
    );
    expect(await setCustomerSms(asked, salon.id, "reminder", false)).toEqual(
      refused("not_allowed"),
    );
  }
  // Nor by asking the database directly.
  const direct = clients.session;
  expect(
    (await direct.from("site_admins").insert({ user_id: userIds[0] })).error,
  ).not.toBeNull();
  expect(
    (
      await direct
        .from("salons")
        .update({ subscription_active: false })
        .eq("id", salon.id)
    ).error,
  ).not.toBeNull();
  for (const [column, value] of [
    ["confirmation_sms", false],
    ["reminder_sms", false],
    ["subscription_ends_on", "2040-01-01"],
  ] as const) {
    const change = { [column]: value };
    expect(
      (await direct.from("salons").update(change).eq("id", salon.id)).error,
      column,
    ).not.toBeNull();
  }
  expect(
    (await direct.from("salons").insert({ slug: "test-x", name: "X" })).error,
  ).not.toBeNull();

  const administrator = must(
    await admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ).users.find((u) => userIds.includes(u.id) && u.last_sign_in_at)!;
  must(
    await admin
      .from("site_admins")
      .insert({ user_id: administrator.id })
      .select(),
  );
  expect(await find(salon.id)).toMatchObject({ subscriptionActive: true });
});

test("a new salon comes with its owner's login and starting hours", async () => {
  const added = await add();
  expect(await find(added.id)).toMatchObject({
    name: "Yeni Salon",
    slug: added.slug,
    subscriptionActive: true,
    owner: { name: "Yeni Sahip", phone: added.phone },
  });
  const page = await loadSalonPage(admin, added.slug);
  expect(page.status).toBe("open");
  if (page.status === "open") {
    expect(page.salon.openWeekdays).toEqual([1, 2, 3, 4, 5, 6]);
  }
});

test("explains what is wrong and leaves no half-made salon", async () => {
  const first = await add();
  const cases = [
    [{ name: " " }, "invalid_salon_name"],
    [{ slug: "Büyük Harf" }, "invalid_slug"],
    [{ slug: first.slug }, "slug_taken"],
    [{ slug: "panel" }, "slug_taken"],
    [{ slug: "yonetim" }, "slug_taken"],
    [{ ownerName: "" }, "invalid_name"],
    [{ phone: "0212 111 22 33" }, "invalid_phone"],
    // One login opens one salon.
    [{ phone: first.phone }, "phone_in_use"],
  ] as const;
  for (const [extra, error] of cases) {
    const values = input(extra);
    expect(await addSalon(clients, values), error).toEqual(refused(error));
    if (values.slug !== first.slug) {
      const left = await admin
        .from("salons")
        .select("id")
        .eq("slug", values.slug);
      expect(left.data).toEqual([]);
    }
  }
});

test("a wrong owner number can be corrected; the old one stops working", async () => {
  const [first, second] = [await add(), await add()];
  const phone = newPhone();
  expect(await saveOwnerPhone(clients, first.id, phone)).toEqual({ ok: true });
  expect((await find(first.id))?.owner?.phone).toBe(phone);
  expect(await saveOwnerPhone(clients, first.id, second.phone)).toEqual(
    refused("phone_in_use"),
  );
  expect(await saveOwnerPhone(clients, first.id, "")).toEqual(
    refused("invalid_phone"),
  );
  expect((await find(first.id))?.owner?.phone).toBe(phone);
});

test("a closed salon takes no bookings and keeps its records", async () => {
  const { slug } = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  );
  const now = new Date("2030-06-01T09:00:00Z");
  const book = (startsAt: string) =>
    createAppointment(
      admin,
      {
        salonSlug: slug,
        serviceId: salon.serviceId,
        staffId: null,
        startsAt,
        customerName: "Test Müşteri",
        phone: "0500 000 00 04",
      },
      now,
    );
  const records = async () =>
    must(
      await admin
        .from("appointments")
        .select("id, status, price")
        .eq("salon_id", salon.id),
    );

  expect(await book("2030-06-03T07:00:00.000Z")).toMatchObject({ ok: true });
  const before = await records();
  expect(before).toHaveLength(1);

  expect(await setSubscription(clients, salon.id, false)).toEqual({ ok: true });
  expect((await loadSalonPage(admin, slug)).status).toBe("closed");
  expect(await book("2030-06-03T08:00:00.000Z")).toEqual(
    refused("salon_closed"),
  );
  expect(await records()).toEqual(before);

  expect(await setSubscription(clients, salon.id, true)).toEqual({ ok: true });
  expect(await book("2030-06-03T08:00:00.000Z")).toMatchObject({ ok: true });
  expect(await setSubscription(clients, randomUUID(), false)).toEqual(
    refused("changed"),
  );
});

test("after its last paid day a salon takes no appointments", async () => {
  const { slug } = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  );
  const today = istanbulDate(new Date());
  const end = (day: string | null) =>
    setSubscriptionEnd(clients, salon.id, day);
  const book = (hour: number) =>
    admin.rpc("book_appointment", {
      p_salon_id: salon.id,
      p_staff_id: salon.ownerStaffId,
      p_service_id: salon.serviceId,
      p_starts_at: `2030-06-10T${hour}:00:00+03:00`,
      p_customer_name: "Test Müşteri",
      p_phone: "+905000000005",
    });

  expect(await end(today)).toEqual({ ok: true });
  expect(await find(salon.id)).toMatchObject({
    subscriptionEndsOn: today,
    isOpen: true,
  });
  expect((await loadSalonPage(admin, slug)).status).toBe("open");
  expect((await book(10)).error).toBeNull();

  // Nobody can choose a past day, so it is written directly.
  for (const wrong of [addDays(today, -1), "2027-02-30", addDays(today, 3000)]) {
    expect(await end(wrong), wrong).toEqual(refused("invalid_end_date"));
  }
  must(
    await admin
      .from("salons")
      .update({ subscription_ends_on: addDays(today, -1) })
      .eq("id", salon.id)
      .select(),
  );
  expect(await find(salon.id)).toMatchObject({
    subscriptionActive: true,
    isOpen: false,
  });
  expect((await loadPanelSession(clients.session))?.member?.salon).toMatchObject(
    { subscriptionActive: false, subscriptionEndsOn: addDays(today, -1) },
  );
  expect((await loadSalonPage(admin, slug)).status).toBe("closed");
  expect((await book(11)).error?.message).toBe("salon_closed");
  const byOwner = await admin.rpc("add_appointment", {
    p_salon_id: salon.id,
    p_staff_id: salon.ownerStaffId,
    p_service_id: salon.serviceId,
    p_starts_at: "2030-06-10T12:00:00+03:00",
    p_customer_name: "Test Müşteri",
  });
  expect(byOwner.error?.message).toBe("salon_closed");
  const slots = () =>
    findFreeSlots(admin, {
      salonId: salon.id,
      serviceId: salon.serviceId,
      staffId: null,
      date: "2030-06-10",
      now: new Date("2030-06-01T09:00:00Z"),
    });
  expect(await slots()).toEqual([]);

  expect(await end(null)).toEqual({ ok: true });
  expect((await slots()).length).toBeGreaterThan(0);
  expect((await book(11)).error).toBeNull();
});

test("customer messages are switched on and off per salon", async () => {
  const { id } = await add();
  const change = (
    kind: "confirmation" | "reminder",
    on: boolean,
    salonId = id,
  ) => setCustomerSms(clients, salonId, kind, on);
  expect(await find(id)).toMatchObject({
    confirmationSms: true,
    reminderSms: true,
  });
  expect(await change("reminder", false)).toEqual({ ok: true });
  expect(await find(id)).toMatchObject({
    confirmationSms: true,
    reminderSms: false,
  });
  expect(await change("confirmation", false)).toEqual({ ok: true });
  expect(await change("reminder", true)).toEqual({ ok: true });
  expect(await find(id)).toMatchObject({
    confirmationSms: false,
    reminderSms: true,
  });
  expect(await change("slug" as never, true)).toEqual(
    refused("invalid_request"),
  );
  expect(await change("reminder", true, randomUUID())).toEqual(
    refused("changed"),
  );
});
