import { randomInt, randomUUID } from "node:crypto";
import { afterAll, describe, expect, test, vi } from "vitest";
import {
  checkPhoneCode,
  sendPhoneCode,
  type CodePurpose,
} from "@/lib/phone-code";
import { admin, must, visitor } from "./helpers";

const phones: string[] = [];
function newPhone() {
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  phones.push(phone);
  return phone;
}

afterAll(async () => {
  must(await admin.from("phone_codes").delete().in("phone", phones).select());
});

/** Stands in for the SMS provider and remembers the last code. */
function inbox() {
  const messages: { phone: string; text: string }[] = [];
  return {
    messages,
    send: async (phone: string, text: string) => {
      messages.push({ phone, text });
    },
    lastCode: () => messages.at(-1)!.text.match(/\d{6}/)![0],
  };
}

const request = (
  phone: string,
  box = inbox(),
  requester: string = randomUUID(),
  purpose: CodePurpose = "booking",
) =>
  sendPhoneCode(admin, { phone, purpose, requester, salonId: null }, box.send);

const check = (phone: string, code: string, purpose: CodePurpose = "booking") =>
  checkPhoneCode(admin, { phone, purpose, code });

/** Makes existing codes look older. */
async function age(phone: string, minutes: number) {
  const rows = must(
    await admin.from("phone_codes").select().eq("phone", phone),
  );
  const shift = (time: string) =>
    new Date(new Date(time).getTime() - minutes * 60_000).toISOString();
  await Promise.all(
    rows.map(async (row) =>
      must(
        await admin
          .from("phone_codes")
          .update({
            created_at: shift(row.created_at),
            expires_at: shift(row.expires_at),
          })
          .eq("id", row.id)
          .select(),
      ),
    ),
  );
}

const wrongCode = (code: string) =>
  String((Number(code) + 1) % 1_000_000).padStart(6, "0");

test("a code arrives by SMS, works once, and is never returned or stored", async () => {
  const phone = newPhone();
  const box = inbox();
  const result = await request(phone.replace("+90", "0"), box);
  expect(result).toEqual({ ok: true });
  expect(box.messages).toHaveLength(1);
  expect(box.messages[0].phone).toBe(phone);
  expect(box.messages[0].text.length).toBeLessThanOrEqual(70);

  const code = box.lastCode();
  const stored = must(
    await admin
      .from("phone_codes")
      .select("code_hash, requester_hash")
      .eq("phone", phone)
      .single(),
  );
  expect(stored.code_hash).toMatch(/^[0-9a-f]{64}$/);

  expect(await check(phone, ` ${code.slice(0, 3)} ${code.slice(3)} `)).toEqual({
    ok: true,
    phone,
  });
  expect(await check(phone, code)).toEqual({ ok: false, error: "expired" });
});

test("a code is tied to its phone and purpose", async () => {
  const [phone, other] = [newPhone(), newPhone()];
  const box = inbox();
  await request(phone, box);
  await request(other);
  const code = box.lastCode();
  expect((await check(phone, code, "cancel")).ok).toBe(false);
  expect((await check(other, code)).ok).toBe(false);
  expect((await check(phone, code)).ok).toBe(true);
});

test("a code stops working after five minutes", async () => {
  const [early, late] = [newPhone(), newPhone()];
  const [earlyBox, lateBox] = [inbox(), inbox()];
  await Promise.all([request(early, earlyBox), request(late, lateBox)]);
  await Promise.all([age(early, 4), age(late, 5)]);
  expect((await check(early, earlyBox.lastCode())).ok).toBe(true);
  expect(await check(late, lateBox.lastCode())).toEqual({
    ok: false,
    error: "expired",
  });
});

test("a new code replaces the old one", async () => {
  const phone = newPhone();
  const [first, second] = [inbox(), inbox()];
  await request(phone, first);
  await age(phone, 2);
  await request(phone, second);
  if (first.lastCode() !== second.lastCode()) {
    expect((await check(phone, first.lastCode())).ok).toBe(false);
  }
  expect((await check(phone, second.lastCode())).ok).toBe(true);
});

describe("attempt limit", () => {
  test("five wrong guesses kill the code, even the right one after", async () => {
    const phone = newPhone();
    const box = inbox();
    await request(phone, box);
    const code = box.lastCode();
    for (const error of ["wrong", "wrong", "wrong", "wrong", "expired"]) {
      expect(await check(phone, wrongCode(code))).toEqual({ ok: false, error });
    }
    expect(await check(phone, code)).toEqual({ ok: false, error: "expired" });
  });

  test("simultaneous guesses are all counted", async () => {
    const phone = newPhone();
    const box = inbox();
    await request(phone, box);
    const code = box.lastCode();
    const results = await Promise.all(
      Array.from({ length: 12 }, () => check(phone, wrongCode(code))),
    );
    expect(results.filter((r) => !r.ok && r.error === "wrong")).toHaveLength(4);
    expect((await check(phone, code)).ok).toBe(false);
  });

  test("the right code sent twice at once is accepted once", async () => {
    const phone = newPhone();
    const box = inbox();
    await request(phone, box);
    const results = await Promise.all(
      Array.from({ length: 4 }, () => check(phone, box.lastCode())),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });

  test("an incomplete code does not cost an attempt", async () => {
    const phone = newPhone();
    const box = inbox();
    await request(phone, box);
    for (const typo of ["", "12345", "1234567", "abcdef", "12345", "12345"]) {
      expect(await check(phone, typo)).toEqual({ ok: false, error: "wrong" });
    }
    expect((await check(phone, box.lastCode())).ok).toBe(true);
  });
});

describe("sending limit", () => {
  test("one code per minute, also when asked at the same moment", async () => {
    const phone = newPhone();
    const box = inbox();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => request(phone, box)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(box.messages).toHaveLength(1);
    expect(await request(phone, box, undefined, "cancel")).toEqual({
      ok: false,
      error: "wait",
    });
    await age(phone, 1);
    expect(await request(phone, box)).toEqual({ ok: true });
  });

  const fill = async (
    count: number,
    row: (i: number) => {
      phone: string;
      requester_hash?: string;
      used_at?: string;
    },
    minutesAgo: number,
  ) =>
    must(
      await admin
        .from("phone_codes")
        .insert(
          Array.from({ length: count }, (_, i) => ({
            purpose: "booking",
            code_hash: "x",
            requester_hash: "x",
            created_at: new Date(
              Date.now() - minutesAgo * 60_000,
            ).toISOString(),
            expires_at: new Date(
              Date.now() - minutesAgo * 60_000,
            ).toISOString(),
            ...row(i),
          })),
        )
        .select(),
    );

  test("five per hour and ten per day for one phone", async () => {
    const [hourly, daily, fine] = [newPhone(), newPhone(), newPhone()];
    await Promise.all([
      fill(5, () => ({ phone: hourly }), 30),
      fill(10, () => ({ phone: daily }), 120),
      fill(9, () => ({ phone: fine }), 120),
    ]);
    const tooMany = { ok: false, error: "too_many" };
    expect(await request(hourly)).toEqual(tooMany);
    expect(await request(daily)).toEqual(tooMany);
    expect(await request(fine)).toEqual({ ok: true });
  });

  test("twenty unused ones per hour for one connection across phones", async () => {
    const requester = randomUUID();
    const first = newPhone();
    await request(first, undefined, requester);
    const { requester_hash } = must(
      await admin
        .from("phone_codes")
        .select("requester_hash")
        .eq("phone", first)
        .single(),
    );
    expect(requester_hash).not.toContain(requester);
    await fill(18, () => ({ phone: newPhone(), requester_hash }), 30);
    // Many customers may share one address: those who typed their code are fine.
    await fill(
      25,
      () => ({
        phone: newPhone(),
        requester_hash,
        used_at: new Date().toISOString(),
      }),
      30,
    );
    expect(await request(newPhone(), undefined, requester)).toEqual({
      ok: true,
    });
    expect(await request(newPhone(), undefined, requester)).toEqual({
      ok: false,
      error: "too_many",
    });
    expect(await request(newPhone())).toEqual({ ok: true });
  });
});

test("an invalid phone and a failing provider are reported", async () => {
  expect(await request("02121112233")).toEqual({
    ok: false,
    error: "invalid_phone",
  });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const failing = async (_: string, text: string) => {
    throw new Error(text);
  };
  expect(
    await sendPhoneCode(
      admin,
      {
        phone: newPhone(),
        purpose: "booking",
        requester: randomUUID(),
        salonId: null,
      },
      failing,
    ),
  ).toEqual({ ok: false, error: "send_failed" });
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/\d{6}/);
  log.mockRestore();
});

test("the browser cannot reach codes or their functions", async () => {
  const results = await Promise.all([
    visitor.from("phone_codes").select(),
    visitor.rpc("create_phone_code", {
      p_phone: "+905000000000",
      p_purpose: "booking",
      p_code_hash: "x",
      p_requester_hash: "x",
    }),
    visitor.rpc("use_phone_code", {
      p_phone: "+905000000000",
      p_purpose: "booking",
      p_code_hash: "x",
    }),
  ]);
  for (const { error } of results) expect(error?.code).toBe("42501");
});
