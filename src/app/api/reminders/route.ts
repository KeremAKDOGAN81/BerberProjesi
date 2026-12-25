import { createHash, timingSafeEqual } from "node:crypto";
import { sendReminders } from "@/lib/reminders";
import { reportProblem } from "@/lib/site-errors";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Called by the timer in vercel.json, which sends CRON_SECRET along. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("CRON_SECRET is missing, so no reminders go out");
    await reportProblem(createAdminClient(), {
      place: "/api/reminders",
      kind: "setting",
      message: "CRON_SECRET is missing, so no reminders go out",
    });
  }
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "not_allowed" }, { status: 401 });
  }
  const result = await sendReminders(createAdminClient());
  // An error status makes the run stand out in Vercel's list.
  return Response.json(result, { status: result.failed ? 500 : 200 });
}
