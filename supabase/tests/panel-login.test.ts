import { randomInt, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { givePanelAccess } from "@/lib/panel-account";
import { sendLoginCode, signIn } from "@/lib/panel-login";
import { loadPanelSession } from "@/lib/panel-session";
import {
  admin,
  cleanUp,
  createSalon,
  createUserId,
  must,
  newVisitor,
  type TestSalon,
} from "./helpers";

const salonIds: string[] = [];
const userIds: string[] = [];
const phones: string[] = [];
let salon: TestSalon;

function newPhone() {
  const phone = `+90500${String(randomInt(10_000_000)).padStart(7, "0")}`;
  phones.push(phone);
  return phone;
}

async function giveAccess(
  phone: string,
  role: Parameters<typeof givePanelAccess>[2],
) {
  const id = await givePanelAccess(admin, phone, role);
  userIds.push(id);
  return id;
}

async function askForCode(phone: string) {
  const sent: string[] = [];
  const result = await sendLoginCode(
    admin,
    { phone, requester: randomUUID() },
    async (_, text) => {
      sent.push(text);
    },
  );
  return { result, sent, code: sent[0]?.match(/\d{6}/)?.[0] ?? "" };
}

async function logIn(phone: string) {
  const { code } = await askForCode(phone);
  const client = newVisitor();
  expect(await signIn(admin, client, { phone, code })).toEqual({ ok: true });
  return client;
}

beforeAll(async () => {
  const [owner, employee] = await Promise.all([
    createUserId(userIds),
    createUserId(userIds),
  ]);
  salon = await createSalon(salonIds, owner, employee);
});

afterAll(async () => {
  must(await admin.from("phone_codes").delete().in("phone", phones).select());
  await cleanUp(salonIds, [...new Set(userIds)]);
});

test("owner and employee sign in by phone and get their own role", async () => {
  const [ownerPhone, employeePhone] = [newPhone(), newPhone()];
  await giveAccess(ownerPhone, { staffId: salon.ownerStaffId });
  await giveAccess(employeePhone, { staffId: salon.employeeStaffId });
  const [owner, employee] = await Promise.all([
    logIn(ownerPhone).then(loadPanelSession),
    logIn(employeePhone).then(loadPanelSession),
  ]);
  expect(owner).toMatchObject({
    isSiteAdmin: false,
    member: { staffId: salon.ownerStaffId, role: "owner", salon: { id: salon.id } },
  });
  expect(employee).toMatchObject({
    isSiteAdmin: false,
    member: { staffId: salon.employeeStaffId, role: "employee" },
  });
});

test("a site administrator is recognised and has no salon", async () => {
  const phone = newPhone();
  await giveAccess(phone, { siteAdmin: true });
  expect(await loadPanelSession(await logIn(phone))).toMatchObject({
    isSiteAdmin: true,
    member: null,
  });
});

test("an unknown number gets the same answer but no SMS and no session", async () => {
  const phone = newPhone();
  const { result, sent } = await askForCode(phone);
  expect(result).toEqual({ ok: true });
  expect(sent).toEqual([]);
});

test("a wrong code opens nothing", async () => {
  const phone = newPhone();
  await giveAccess(phone, { siteAdmin: true });
  const { code } = await askForCode(phone);
  const wrong = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
  const client = newVisitor();
  expect(await signIn(admin, client, { phone, code: wrong })).toEqual({
    ok: false,
    error: "wrong",
  });
  expect(await loadPanelSession(client)).toBeNull();
});

test("a deactivated employee cannot sign in, and an open session loses the salon", async () => {
  const phone = newPhone();
  const added = must(
    await admin
      .from("staff")
      .insert({ salon_id: salon.id, name: "Ayrılan" })
      .select("id")
      .single(),
  );
  await giveAccess(phone, { staffId: added.id });
  const open = await logIn(phone);
  must(
    await admin
      .from("phone_codes")
      .update({ created_at: new Date(Date.now() - 120_000).toISOString() })
      .eq("phone", phone)
      .select(),
  );
  const { code } = await askForCode(phone);

  must(
    await admin
      .from("staff")
      .update({ is_active: false })
      .eq("id", added.id)
      .select(),
  );
  expect((await loadPanelSession(open))?.member).toBeNull();
  // The code was sent while the job was still active.
  expect((await signIn(admin, newVisitor(), { phone, code })).ok).toBe(false);
});

test("a second role reuses the same login", async () => {
  const phone = newPhone();
  const first = await giveAccess(phone, { siteAdmin: true });
  const again = await giveAccess(phone.replace("+90", "0"), {
    siteAdmin: true,
  });
  expect(again).toBe(first);
});

test("nobody signed in means no session", async () => {
  expect(await loadPanelSession(newVisitor())).toBeNull();
});
