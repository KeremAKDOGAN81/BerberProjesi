import type { SupabaseClient } from "@supabase/supabase-js";
import { reminderText } from "./customer-sms";
import { addDays, istanbulDate, istanbulInstant } from "./istanbul-time";
import { reportProblem } from "./site-errors";
import { sendSms } from "./sms";
import { sendCountedSms, SmsLimitError, smsProblem } from "./sms-usage";

type Claimed = {
  appointment_id: string;
  starts_at: string;
  phone: string;
  salon_id: string;
  salon_name: string;
  salon_slug: string;
};

/**
 * Reminds every salon's customers of tomorrow's appointments. Safe to run
 * again: whoever has been written to is marked and left alone. Needs server
 * rights.
 */
export async function sendReminders(
  db: SupabaseClient,
  { now = new Date(), send = sendSms } = {},
): Promise<{ sent: number; failed: number }> {
  const today = istanbulDate(now);
  const dayStart = (days: number) =>
    istanbulInstant(addDays(today, days), 0).toISOString();
  let sent = 0;
  const failed: string[] = [];
  let cause: unknown;

  for (;;) {
    const { data, error } = await db.rpc("claim_reminders", {
      p_from: dayStart(1),
      p_to: dayStart(2),
      p_booked_before: dayStart(0),
    });
    if (error) throw new Error(`Could not load reminders (${error.code})`);
    const claimed = data as Claimed[];
    if (claimed.length === 0) break;

    const results = await Promise.allSettled(
      claimed.map((row) =>
        sendCountedSms(
          db,
          { salonId: row.salon_id, kind: "reminder", now },
          row.phone,
          reminderText(
            { name: row.salon_name, slug: row.salon_slug },
            row.starts_at,
          ),
          send,
        ),
      ),
    );
    const missed = claimed.filter((_, i) => results[i].status === "rejected");
    for (const result of results) {
      // The limit is the one thing the administrator can change right away.
      if (result.status === "rejected" && !(cause instanceof SmsLimitError)) {
        cause = result.reason;
      }
    }
    sent += claimed.length - missed.length;
    failed.push(...missed.map((row) => row.appointment_id));
    // Not one got through: the provider is down, so leave the rest for later.
    if (missed.length === claimed.length) break;
  }

  if (failed.length) {
    // The provider's error may quote the message, so keep it out of the log.
    console.error(`${failed.length} reminder SMS could not be sent`);
    const { error } = await db
      .from("appointments")
      .update({ reminded_at: null })
      .in("id", failed);
    if (error) throw new Error(`Could not release reminders (${error.code})`);
    await reportProblem(db, {
      place: "sms-reminder",
      ...smsProblem(cause, "Reminder SMS could not be sent"),
    });
  }
  return { sent, failed: failed.length };
}
