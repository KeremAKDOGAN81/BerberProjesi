import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { sendPhoneCode } from "@/lib/phone-code";
import { clearProblems, loadProblems } from "@/lib/site-admin";
import { reportProblem } from "@/lib/site-errors";
import { admin, cleanUp, createUser, must, visitor } from "./helpers";

// The list is shared with the real site, so only rows with this mark are
// counted on and removed.
const place = `test-${randomUUID()}`;
const phone = "+905000000079";
const userIds: string[] = [];
let session = visitor;

beforeAll(async () => {
  const user = await createUser(userIds);
  session = user.client;
});
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await admin.from("site_errors").delete().like("place", "test-%");
  await admin.from("phone_codes").delete().eq("phone", phone);
  await cleanUp([], userIds);
});

const own = async () =>
  must(await admin.from("site_errors").select("*").eq("place", place));
const report = (message: string, send = vi.fn(async () => {})) =>
  reportProblem(admin, { place, kind: "render", message }, send);

test("counts the same problem once, and only on the live site", async () => {
  await report("Could not load salon");
  expect(await own()).toEqual([]);

  vi.stubEnv("NODE_ENV", "production");
  const send = vi.fn(async () => {});
  // Something is in the list already or not: at most the first may write.
  await Promise.all([
    report("Could not load salon", send),
    report("Could not load salon", send),
    report("Could not load salon", send),
  ]);
  await report("Müşteri 0500 111 22 33 bulunamadı", send);
  const rows = await own();
  expect(rows.map((r) => [r.message, r.times]).toSorted()).toEqual([
    ["Could not load salon", 3],
    ["Müşteri … bulunamadı", 1],
  ]);
  const admins = must(await admin.from("site_admins").select("user_id")).length;
  expect(send.mock.calls.length).toBeLessThanOrEqual(admins);

  // The list is not empty now, so nobody is written to again.
  send.mockClear();
  await report("Another one", send);
  expect(send).not.toHaveBeenCalled();
});

test("only a site administrator reads and clears the list", async () => {
  for (const asked of [
    { session, db: admin },
    { session: visitor, db: admin },
  ]) {
    expect(await loadProblems(asked)).toBeNull();
    expect(await clearProblems(asked, new Date().toISOString())).toEqual({
      ok: false,
      error: "not_allowed",
    });
  }
  for (const client of [session, visitor]) {
    expect((await client.from("site_errors").select("*")).error?.code).toBe(
      "42501",
    );
  }

  must(
    await admin.from("site_admins").insert({ user_id: userIds[0] }).select(),
  );
  const list = (await loadProblems({ session, db: admin }))!;
  const mine = list.filter((problem) => problem.place === place);
  expect(mine).toHaveLength(3);
  expect(list.map((p) => p.lastAt)).toEqual(
    list
      .map((p) => p.lastAt)
      .toSorted()
      .toReversed(),
  );
  expect(
    await clearProblems({ session, db: admin }, "yesterday"),
  ).toMatchObject({ error: "invalid_request" });
  // Before anything happened: nothing goes, so the real list is safe here.
  expect(
    await clearProblems({ session, db: admin }, "2020-01-01T00:00:00Z"),
  ).toEqual({ ok: true });
  expect(await own()).toHaveLength(3);
});

test("a code that cannot be sent is reported without the number", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.spyOn(console, "error").mockImplementation(() => {});
  const calls: unknown[] = [];
  const db = new Proxy(admin, {
    get(target, key) {
      if (key !== "rpc") return Reflect.get(target, key);
      return (name: string, args: Record<string, unknown>) => {
        if (name !== "record_site_error") return target.rpc(name, args);
        calls.push(args);
        return Promise.resolve({ data: false, error: null });
      };
    },
  });
  const result = await sendPhoneCode(
    db,
    { phone, purpose: "booking", requester: randomUUID(), salonId: null },
    async () => {
      throw new Error(`${phone} refused`);
    },
  );
  expect(result).toEqual({ ok: false, error: "send_failed" });
  expect(calls).toEqual([
    {
      p_place: "sms-code",
      p_kind: "send",
      p_message: "SMS could not be sent",
    },
  ]);
});
