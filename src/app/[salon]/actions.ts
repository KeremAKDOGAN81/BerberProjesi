"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";
import type { BookingRequest } from "@/lib/create-appointment";
import { notifyAppointment } from "@/lib/notifications";
import { proofCookie } from "@/lib/proof-cookie";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  confirmBooking,
  requestBooking,
  type VerifiedBookingResult,
} from "@/lib/verified-booking";
import { visitorAddress } from "@/lib/visitor-address";

// Nothing here books without a verified number.

export async function submitBooking(
  request: BookingRequest,
): Promise<VerifiedBookingResult> {
  const db = createAdminClient();
  return announce(
    db,
    await requestBooking(
      { db, proofs: await proofCookie("booking") },
      request,
      await visitorAddress(),
    ),
  );
}

export async function submitBookingCode(
  request: BookingRequest,
  code: string,
): Promise<VerifiedBookingResult> {
  const db = createAdminClient();
  return announce(
    db,
    await confirmBooking(
      { db, proofs: await proofCookie("booking") },
      request,
      code,
    ),
  );
}

/** Tells the salon once the customer has their answer. */
function announce(db: SupabaseClient, result: VerifiedBookingResult) {
  if (result.ok) {
    const { staffId, startsAt } = result;
    after(() =>
      notifyAppointment(db, {
        event: "booked",
        by: "customer",
        appointment: { staffId, startsAt },
      }),
    );
  }
  return result;
}
