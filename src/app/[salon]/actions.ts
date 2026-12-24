"use server";

import { cookies } from "next/headers";
import type { BookingRequest } from "@/lib/create-appointment";
import { PROOF_MINUTES } from "@/lib/phone-proof";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  confirmBooking,
  requestBooking,
  type ProofStore,
  type VerifiedBookingResult,
} from "@/lib/verified-booking";
import { visitorAddress } from "@/lib/visitor-address";

const COOKIE = "telefon-onayi";

async function proofCookie(): Promise<ProofStore> {
  const store = await cookies();
  return {
    get: () => store.get(COOKIE)?.value,
    set: (proof) => {
      store.set(COOKIE, proof, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: PROOF_MINUTES * 60,
        path: "/",
      });
    },
    clear: () => {
      if (store.has(COOKIE)) store.delete(COOKIE);
    },
  };
}

// Nothing here books without a verified number.

export async function submitBooking(
  request: BookingRequest,
): Promise<VerifiedBookingResult> {
  return requestBooking(
    { db: createAdminClient(), proofs: await proofCookie() },
    request,
    await visitorAddress(),
  );
}

export async function submitBookingCode(
  request: BookingRequest,
  code: string,
): Promise<VerifiedBookingResult> {
  return confirmBooking(
    { db: createAdminClient(), proofs: await proofCookie() },
    request,
    code,
  );
}
