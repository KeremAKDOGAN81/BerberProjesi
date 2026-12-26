import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import {
  cancelMyAppointment,
  confirmMyAppointments,
  requestMyAppointments,
} from "@/lib/my-appointments";
import { sendPhoneCode, type CodePurpose } from "@/lib/phone-code";
import { createPhoneProof, type ProofStore } from "@/lib/phone-proof";
import {
  admin,
  cleanUp,
  createSalon,
  createUserId,
  must,
  type TestSalon,
} from "./helpers";

const now = new Date("2030-06-01T09:00:00Z");
const [TEN, ELEVEN] = ["2030-06-03T07:00:00.000Z", "2030-06-03T08:00:00.000Z"];
const salonIds: string[] = [];
const userIds: string[] = [];
const phones: string[] = [];
type Salon = TestSalon & { slug: string };
let salon: Salon;

const refused = (error: string) => ({ ok: false, error });
const list = (...ids: string[]) => ({
  ok: true,
  appointments: ids.map((id) => expect.objectContaining({ id })),
});

async function newSalon(): Promise<Salon> {
  const created = await createSalon(salonIds, userIds[0], userIds[1]);
  const { slug } = must(
    await admin.from("salons").select("slug").eq("id", created.id).single(),
  );
  return { ...created, slug };
}

/** One customer with their own browser and phone. */
function customer(at = salon) {
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  phones.push(phone);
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
  const send = async (_: string, text: string) => {
    messages.push(text);
  };
  const { slug } = at;
  return {
    phone,
    proofs,
    messages,
    code: () => messages.at(-1)!.match(/\d{6}/)![0],
    book: async (startsAt = TEN, where = at): Promise<string> => {
      const { id } = must(
        await admin
          .from("appointments")
          .insert({
            salon_id: where.id,
            staff_id: where.ownerStaffId,
            service_id: where.serviceId,
            starts_at: startsAt,
            ends_at: new Date(Date.parse(startsAt) + 1_800_000).toISOString(),
            customer_name: "Test Müşteri",
          })
          .select("id")
          .single(),
      );
      const contact = await admin
        .from("appointment_contacts")
        .insert({ appointment_id: id, salon_id: where.id, phone });
      expect(contact.error).toBeNull();
      return id;
    },
    ask: (time = now) =>
      requestMyAppointments(
        { db: admin, proofs, now: time },
        { slug, phone },
        randomUUID(),
        send,
      ),
    confirm: (code: string) =>
      confirmMyAppointments({ db: admin, proofs, now }, { slug, phone, code }),
    verify: () => proofs.set(createPhoneProof(phone, "cancel", now)),
    cancel: (id: string, time = now) =>
      cancelMyAppointment(
        { db: admin, proofs, now: time },
        { slug, phone, id },
      ),
    codeFor: (purpose: CodePurpose) =>
      sendPhoneCode(
        admin,
        { phone, purpose, requester: randomUUID(), salonId: null },
        send,
      ),
  };
}
const statusOf = async (id: string) =>
  must(await admin.from("appointments").select("status").eq("id", id).single())
    .status;

beforeAll(async () => {
  userIds.push(await createUserId([]), await createUserId([]));
});
beforeEach(async () => {
  salon = await newSalon();
});
afterAll(async () => {
  must(await admin.from("phone_codes").delete().in("phone", phones).select());
  await cleanUp(salonIds, userIds);
});

test("a customer sees and cancels an appointment after typing the code", async () => {
  const ayse = customer();
  const id = await ayse.book();

  const answer = await ayse.ask();
  // Nothing about the appointment or the code before the number is verified.
  expect(answer).toEqual(refused("code_sent"));
  expect(await ayse.cancel(id)).toEqual(refused("expired"));
  const wrong = ayse.code() === "000000" ? "111111" : "000000";
  expect(await ayse.confirm(wrong)).toEqual(refused("wrong"));
  expect(await ayse.cancel(id)).toEqual(refused("expired"));
  expect(await statusOf(id)).toBe("booked");

  expect(await ayse.confirm(ayse.code())).toEqual({
    ok: true,
    appointments: [
      {
        id,
        startsAt: TEN,
        durationMinutes: 30,
        price: 300,
        serviceName: "Saç",
        staffName: "Sahip",
      },
    ],
  });
  expect(await ayse.cancel(id)).toEqual(list());
  expect(await statusOf(id)).toBe("cancelled");
  // The time is free again for someone else.
  await customer().book(TEN);
});

test("nobody sees or cancels someone else's appointment", async () => {
  const [ayse, ali] = [customer(), customer()];
  const [hers, his] = [await ayse.book(TEN), await ali.book(ELEVEN)];
  ali.verify();
  expect(await ali.ask()).toEqual(list(his));
  expect(await ali.cancel(hers)).toEqual({
    ...refused("changed"),
    appointments: [expect.objectContaining({ id: his })],
  });

  // Ali's proof does not work together with Ayşe's number.
  ayse.proofs.set(ali.proofs.get()!);
  expect(await ayse.cancel(hers)).toEqual(refused("expired"));
  expect(await ayse.ask()).toEqual(refused("code_sent"));
  expect(await statusOf(hers)).toBe("booked");
  expect(await statusOf(his)).toBe("booked");
});

test("each salon shows and cancels only its own appointments", async () => {
  const other = await newSalon();
  const ayse = customer();
  const [here, there] = [await ayse.book(TEN), await ayse.book(TEN, other)];
  ayse.verify();
  expect(await ayse.ask()).toEqual(list(here));
  expect(await ayse.cancel(there)).toMatchObject(refused("changed"));
  expect(await statusOf(there)).toBe("booked");
});

test("codes and proofs meant for booking do not open the list", async () => {
  const ayse = customer();
  const id = await ayse.book();
  await ayse.codeFor("booking");
  expect(await ayse.confirm(ayse.code())).toEqual(refused("expired"));
  ayse.proofs.set(createPhoneProof(ayse.phone, "booking", now));
  expect(await ayse.cancel(id)).toEqual(refused("expired"));
  // A real proof runs out too.
  ayse.verify();
  const later = new Date(now.getTime() + 15 * 60_000);
  expect(await ayse.cancel(id, later)).toEqual(refused("expired"));
  expect(await statusOf(id)).toBe("booked");
});

test("a number without an appointment gets the same answer but no SMS", async () => {
  const [ayse, ali] = [customer(), customer()];
  await ayse.book();
  expect(await ali.ask()).toEqual(await ayse.ask());
  expect(ayse.messages).toHaveLength(1);
  expect(ali.messages).toHaveLength(0);
});

test("only appointments that are still ahead can be cancelled", async () => {
  const ayse = customer();
  const [first, second] = [await ayse.book(TEN), await ayse.book(ELEVEN)];
  const start = new Date(TEN);
  const before = new Date(start.getTime() - 60_000);
  ayse.proofs.set(createPhoneProof(ayse.phone, "cancel", before));
  expect(await ayse.ask(before)).toEqual(list(first, second));
  expect(await ayse.ask(start)).toEqual(list(second));
  expect(await ayse.cancel(first, start)).toMatchObject(refused("changed"));
  expect(await statusOf(first)).toBe("booked");
  // Until the last minute it works, but only once.
  expect(await ayse.cancel(first, before)).toEqual(list(second));
  expect(await ayse.cancel(first, before)).toMatchObject(refused("changed"));
});

test("a salon with a closed subscription still lets customers cancel", async () => {
  const ayse = customer();
  const id = await ayse.book();
  must(
    await admin
      .from("salons")
      .update({ subscription_active: false })
      .eq("id", salon.id)
      .select(),
  );
  expect(await ayse.ask()).toEqual(refused("code_sent"));
  expect(await ayse.confirm(ayse.code())).toEqual(list(id));
  expect(await ayse.cancel(id)).toEqual(list());
});

test("malformed requests are refused", async () => {
  const context = { db: admin, proofs: customer().proofs, now };
  const phone = "05001112233";
  expect(
    await requestMyAppointments(context, { slug: "yok-boyle", phone }, "x"),
  ).toEqual(refused("invalid_request"));
  expect(
    await requestMyAppointments(context, { slug: salon.slug, phone: "1" }, "x"),
  ).toEqual(refused("invalid_phone"));
  expect(
    await cancelMyAppointment(context, { slug: salon.slug, phone, id: "x" }),
  ).toEqual(refused("invalid_request"));
});
