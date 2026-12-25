import { expect, test } from "vitest";
import { createAppointment } from "@/lib/create-appointment";
import { findFreeSlots } from "@/lib/find-free-slots";
import { loadMinNotice, saveMinNotice } from "@/lib/min-notice";
import { addAppointment } from "@/lib/owner-schedule";
import { admin, must } from "./helpers";
import {
  as,
  employee,
  MONDAY,
  ok,
  otherOwner,
  owner,
  refused,
  salon,
  setUpSettingsSalon,
} from "./settings-salon";

setUpSettingsSalon({ everyone: true });

const at = (time: string) => new Date(`${MONDAY}T${time}:00+03:00`);
const firstFree = async (now: Date) =>
  (
    await findFreeSlots(admin, {
      salonId: salon.id,
      serviceId: salon.serviceId,
      staffId: null,
      date: MONDAY,
      now,
    })
  )[0]?.startsAt;

test("customers cannot book closer than the limit, the owner can", async () => {
  expect(await firstFree(at("10:00"))).toBe(at("10:30").toISOString());
  expect(await saveMinNotice(as(owner), 120)).toEqual(ok);
  expect(await loadMinNotice(owner.client, salon.id)).toBe(120);
  expect(await firstFree(at("10:00"))).toBe(at("12:00").toISOString());

  const { slug } = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  );
  const book = (time: string, now: Date) =>
    createAppointment(
      admin,
      {
        salonSlug: slug,
        serviceId: salon.serviceId,
        staffId: null,
        startsAt: at(time).toISOString(),
        customerName: "Ayşe Deneme",
        phone: "0500 111 22 33",
      },
      now,
    );
  expect(await book("11:30", at("10:00"))).toEqual(refused("slot_taken"));
  // Picked at 09:59 and confirmed a few minutes later.
  expect(await book("12:00", at("10:05"))).toMatchObject(ok);
  expect(await book("12:30", at("10:41"))).toEqual(refused("slot_taken"));

  expect(
    await addAppointment(
      as(owner),
      {
        serviceId: salon.serviceId,
        staffId: salon.ownerStaffId,
        date: MONDAY,
        time: "10:30",
        customerName: "Kapıdan Gelen",
        phone: "",
      },
      at("10:00"),
    ),
  ).toEqual(ok);
});

test("only the owner sets the limit, and only to an offered one", async () => {
  expect(await saveMinNotice(as(employee), 60)).toEqual(refused("not_allowed"));
  expect(await saveMinNotice(as(owner), 45)).toEqual(
    refused("invalid_request"),
  );
  expect(await saveMinNotice(as(otherOwner), 60)).toEqual(ok);
  expect(await loadMinNotice(owner.client, salon.id)).toBe(0);
  // Not by going around the server either.
  for (const user of [owner, employee]) {
    const { error } = await user.client
      .from("salons")
      .update({ min_notice_minutes: 60 })
      .eq("id", salon.id);
    expect(error?.code).toBe("42501");
  }
});
