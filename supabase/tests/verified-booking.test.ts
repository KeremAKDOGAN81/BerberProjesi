import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { sendPhoneCode, type CodePurpose } from "@/lib/phone-code";
import {
  createPhoneProof,
  isPhoneProof,
  type ProofStore,
} from "@/lib/phone-proof";
import { confirmBooking, requestBooking } from "@/lib/verified-booking";
import { admin, cleanUp, createSalon, createUserId, must } from "./helpers";

const now = new Date("2030-06-01T09:00:00Z");
const [TEN, ELEVEN] = ["2030-06-03T07:00:00.000Z", "2030-06-03T08:00:00.000Z"];
const salonIds: string[] = [];
const userIds: string[] = [];
const phones: string[] = [];
let salonId: string;
let slug: string;
let serviceId: string;

const refused = (error: string) => ({ ok: false, error });
function newPhone() {
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  phones.push(phone);
  return phone;
}

/** One customer with their own browser and phone. */
function customer(phone = newPhone()) {
  const messages: string[] = [];
  let proof: string | undefined;
  const proofs: ProofStore = {
    get: () => proof,
    set: (value) => {
      proof = value;
    },
    clear: () => {
      proof = undefined;
    },
  };
  const request = (startsAt: string) => ({
    salonSlug: slug,
    serviceId,
    staffId: null,
    startsAt,
    customerName: "Test Müşteri",
    phone,
  });
  const context = { db: admin, proofs, now };
  const send = async (_: string, text: string) => {
    messages.push(text);
  };
  return {
    phone,
    proofs,
    messages,
    code: () => messages.at(-1)!.match(/\d{6}/)![0],
    ask: (startsAt = TEN) =>
      requestBooking(context, request(startsAt), randomUUID(), send),
    confirm: (code: string, startsAt = TEN) =>
      confirmBooking(context, request(startsAt), code),
    codeFor: (purpose: CodePurpose) =>
      sendPhoneCode(
        admin,
        { phone, purpose, requester: randomUUID(), salonId: null },
        send,
      ),
  };
}
const booked = async () =>
  must(await admin.from("appointments").select("id").eq("salon_id", salonId))
    .length;

beforeAll(async () => {
  userIds.push(await createUserId([]), await createUserId([]));
});
beforeEach(async () => {
  // A person's login may belong to several test salons; nobody signs in here.
  const salon = await createSalon(salonIds, userIds[0], userIds[1]);
  salonId = salon.id;
  serviceId = salon.serviceId;
  slug = must(
    await admin.from("salons").select("slug").eq("id", salonId).single(),
  ).slug;
});
afterAll(async () => {
  must(await admin.from("phone_codes").delete().in("phone", phones).select());
  await cleanUp(salonIds, userIds);
});

test("nothing is booked before the right code is typed", async () => {
  const ayse = customer();
  const answer = await ayse.ask();
  expect(answer).toEqual(refused("code_sent"));
  expect(JSON.stringify(answer)).not.toContain(ayse.code());
  expect(ayse.messages).toHaveLength(1);
  expect(await booked()).toBe(0);

  const wrong = ayse.code() === "000000" ? "111111" : "000000";
  expect(await ayse.confirm(wrong)).toEqual(refused("wrong"));
  expect(await ayse.confirm("")).toEqual(refused("wrong"));
  expect(await booked()).toBe(0);

  expect(await ayse.confirm(ayse.code())).toMatchObject({
    ok: true,
    startsAt: TEN,
  });
  expect(await booked()).toBe(1);
  // Neither the code nor the proof opens a second booking.
  expect(await ayse.confirm(ayse.code(), ELEVEN)).toEqual(refused("expired"));
  expect(ayse.proofs.get()).toBeUndefined();
  expect(await booked()).toBe(1);
});

test("a code works only for its own number and purpose", async () => {
  const [ayse, ali] = [customer(), customer()];
  await ayse.ask();
  expect(await ali.confirm(ayse.code())).toEqual(refused("expired"));

  const panel = customer();
  await panel.codeFor("panel");
  expect(await panel.confirm(panel.code())).toEqual(refused("expired"));
  expect(await booked()).toBe(0);
});

test("when the time is taken meanwhile, another needs no new code", async () => {
  const [ayse, ali] = [customer(), customer()];
  await Promise.all([ayse.ask(), ali.ask()]);
  expect(await ali.confirm(ali.code())).toMatchObject({ ok: true });
  expect(await ayse.confirm(ayse.code())).toEqual(refused("slot_taken"));
  expect(await ayse.ask(ELEVEN)).toMatchObject({ ok: true, startsAt: ELEVEN });
  expect(ayse.messages).toHaveLength(1);
});

test("a proof cannot be forged, lent to another number or kept", async () => {
  const [ayse, ali] = [customer(), customer()];
  const proof = createPhoneProof(ayse.phone, "booking", now);
  const later = new Date(now.getTime() + 15 * 60_000);
  expect(isPhoneProof(proof, ayse.phone, "booking", now)).toBe(true);
  expect(isPhoneProof(proof, ayse.phone, "booking", later)).toBe(false);
  expect(isPhoneProof(proof, ayse.phone, "cancel", now)).toBe(false);
  // Moving the end of its life breaks the signature.
  const longer = proof.replace(/^\d+/, (time) => String(Number(time) + 1e6));
  expect(isPhoneProof(longer, ayse.phone, "booking", now)).toBe(false);
  for (const bad of [
    undefined,
    "",
    "x",
    `${later.getTime()}.${"0".repeat(64)}`,
  ]) {
    expect(isPhoneProof(bad, ayse.phone, "booking", now)).toBe(false);
  }
  ali.proofs.set(proof);
  expect(await ali.ask()).toEqual(refused("code_sent"));
  expect(await booked()).toBe(0);
});

test("no SMS for a time or salon that cannot be booked", async () => {
  const [first, second] = [customer(), customer()];
  await first.ask();
  await first.confirm(first.code());
  expect(await second.ask()).toEqual(refused("slot_taken"));
  must(
    await admin
      .from("salons")
      .update({ subscription_active: false })
      .eq("id", salonId)
      .select(),
  );
  expect(await second.ask(ELEVEN)).toEqual(refused("salon_closed"));
  expect(second.messages).toHaveLength(0);
});

test("a full number is named only to the person who owns it", async () => {
  const phone = newPhone();
  for (const startsAt of ["2030-06-10T07:00:00Z", "2030-06-10T08:00:00Z"]) {
    const { error } = await admin.rpc("book_appointment", {
      p_salon_id: salonId,
      p_staff_id: must(
        await admin
          .from("staff")
          .select("id")
          .eq("salon_id", salonId)
          .eq("role", "owner")
          .single(),
      ).id,
      p_service_id: serviceId,
      p_starts_at: startsAt,
      p_customer_name: "Test Müşteri",
      p_phone: phone,
    });
    expect(error).toBeNull();
  }
  const ayse = customer(phone);
  expect(await ayse.ask()).toEqual(refused("code_sent"));
  expect(await ayse.confirm(ayse.code())).toEqual(refused("limit_reached"));
  expect(await booked()).toBe(2);
});
