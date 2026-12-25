import type { SupabaseClient } from "@supabase/supabase-js";
import { istanbulInstant } from "./istanbul-time";

/** What came before one appointment, by the customer's phone number. */
export type CustomerHistory = {
  visits: number;
  noShows: number;
  /** Null when they have never been here. */
  last: { startsAt: string; serviceName: string } | null;
};

type Row = {
  appointment_id: string;
  visits: number;
  no_shows: number;
  last_visit_at: string | null;
  last_service: string | null;
};

/** Appointment id to history. Those without a number are left out. */
export type CustomerHistories = Record<string, CustomerHistory>;

/**
 * The histories of everyone in the calendar that day. Needs a server-side
 * client; the caller must have checked that the viewer owns the salon.
 */
export async function loadCustomerHistories(
  db: SupabaseClient,
  salonId: string,
  date: string,
  now: Date,
): Promise<CustomerHistories> {
  const { data, error } = await db.rpc("customer_history", {
    p_salon_id: salonId,
    p_from: istanbulInstant(date, 0).toISOString(),
    p_to: istanbulInstant(date, 24 * 60).toISOString(),
    p_now: now.toISOString(),
  });
  if (error) throw new Error("Could not load customer histories");
  return Object.fromEntries(
    (data as Row[]).map((row) => [
      row.appointment_id,
      {
        visits: row.visits,
        noShows: row.no_shows,
        last:
          row.last_visit_at && row.last_service
            ? { startsAt: row.last_visit_at, serviceName: row.last_service }
            : null,
      },
    ]),
  );
}
