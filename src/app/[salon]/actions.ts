"use server";

import {
  createAppointment,
  type BookingRequest,
  type BookingResult,
} from "@/lib/create-appointment";
import { createAdminClient } from "@/lib/supabase/admin";

export async function bookAppointment(
  request: BookingRequest,
): Promise<BookingResult> {
  return createAppointment(createAdminClient(), request);
}
