"use server";

import type { BookingRequest } from "@/lib/create-appointment";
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
  return requestBooking(
    { db: createAdminClient(), proofs: await proofCookie("booking") },
    request,
    await visitorAddress(),
  );
}

export async function submitBookingCode(
  request: BookingRequest,
  code: string,
): Promise<VerifiedBookingResult> {
  return confirmBooking(
    { db: createAdminClient(), proofs: await proofCookie("booking") },
    request,
    code,
  );
}
