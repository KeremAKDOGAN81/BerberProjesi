import type { NextRequest } from "next/server";
import { isCalendarDate } from "@/lib/istanbul-time";
import { findFreeSlots } from "@/lib/find-free-slots";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Free start times for the public page. Returns times and nothing else. */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const slug = query.get("salon") ?? "";
  const serviceId = query.get("service") ?? "";
  const staffId = query.get("staff");
  const date = query.get("date") ?? "";

  if (
    !/^[a-z0-9-]{3,50}$/.test(slug) ||
    !UUID.test(serviceId) ||
    (staffId !== null && !UUID.test(staffId)) ||
    !isCalendarDate(date)
  ) {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  const db = createAdminClient();
  const salon = await db
    .from("salons")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (salon.error) {
    throw new Error("Could not load salon", { cause: salon.error });
  }

  const slots = salon.data
    ? await findFreeSlots(db, {
        salonId: salon.data.id,
        serviceId,
        staffId,
        date,
      })
    : [];
  return Response.json(
    { times: slots.map((slot) => slot.startsAt) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
