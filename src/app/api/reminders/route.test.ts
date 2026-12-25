import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET } from "./route";

const { sendReminders } = vi.hoisted(() => ({ sendReminders: vi.fn() }));
vi.mock("@/lib/reminders", () => ({ sendReminders }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));

const KEY = "gizli-deneme-anahtari";
const call = (authorization?: string) =>
  GET(
    new Request("http://localhost/api/reminders", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", KEY);
  sendReminders.mockResolvedValue({ sent: 2, failed: 0 });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  sendReminders.mockReset();
});

test("the timer with the right key sends, and gets back only counts", async () => {
  const response = await call(`Bearer ${KEY}`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sent: 2, failed: 0 });
});

test("nobody else can set it off", async () => {
  for (const key of [undefined, "Bearer ", "Bearer yanlis", KEY]) {
    expect((await call(key)).status).toBe(401);
  }
  expect(sendReminders).not.toHaveBeenCalled();
});

test("without a key on the server it stays shut", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("CRON_SECRET", "");
  for (const key of [undefined, "Bearer ", "Bearer undefined"]) {
    expect((await call(key)).status).toBe(401);
  }
  expect(sendReminders).not.toHaveBeenCalled();
  expect(log).toHaveBeenCalled();
});

test("messages that failed show up as a failed run", async () => {
  sendReminders.mockResolvedValue({ sent: 1, failed: 1 });
  expect((await call(`Bearer ${KEY}`)).status).toBe(500);
});
