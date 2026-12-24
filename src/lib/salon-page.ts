import type { SupabaseClient } from "@supabase/supabase-js";

export type SalonPageData = {
  name: string;
  services: {
    id: string;
    name: string;
    durationMinutes: number;
    price: number;
  }[];
  staff: { id: string; name: string; serviceIds: string[] }[];
  /** Weekdays (1 = Monday) on which at least someone may work. */
  openWeekdays: number[];
};

type SalonRow = {
  name: string;
  subscription_active: boolean;
  services: {
    id: string;
    name: string;
    duration_minutes: number;
    price: number;
    is_active: boolean;
  }[];
  staff: {
    id: string;
    name: string;
    is_active: boolean;
    is_bookable: boolean;
    staff_services: { service_id: string }[];
    staff_hours: { weekday: number; is_off: boolean }[];
  }[];
  salon_hours: { weekday: number }[];
};

export type SalonPage =
  | { status: "not_found" }
  | { status: "closed"; name: string }
  | { status: "open"; salon: SalonPageData };

/** Public information only: nothing about customers or appointments. */
export async function loadSalonPage(
  db: SupabaseClient,
  slug: string,
): Promise<SalonPage> {
  if (!/^[a-z0-9-]{3,50}$/.test(slug)) return { status: "not_found" };

  const { data, error } = await db
    .from("salons")
    .select(
      `name, subscription_active,
       services(id, name, duration_minutes, price, is_active),
       staff(id, name, is_active, is_bookable,
         staff_services(service_id), staff_hours(weekday, is_off)),
       salon_hours(weekday)`,
    )
    .eq("slug", slug)
    .maybeSingle<SalonRow>();
  if (error) throw new Error("Could not load salon", { cause: error });
  if (!data) return { status: "not_found" };
  if (!data.subscription_active) return { status: "closed", name: data.name };

  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "tr");
  const staff = data.staff.filter((s) => s.is_active && s.is_bookable);
  const offered = new Set(
    staff.flatMap((s) => s.staff_services.map((row) => row.service_id)),
  );
  const openWeekdays = new Set([
    ...data.salon_hours.map((h) => h.weekday),
    ...staff.flatMap((s) =>
      s.staff_hours.filter((h) => !h.is_off).map((h) => h.weekday),
    ),
  ]);

  return {
    status: "open",
    salon: {
      name: data.name,
      services: data.services
        .filter((s) => s.is_active && offered.has(s.id))
        .sort((a, b) => a.price - b.price || byName(a, b))
        .map((s) => ({
          id: s.id,
          name: s.name,
          durationMinutes: s.duration_minutes,
          price: s.price,
        })),
      staff: staff.sort(byName).map((s) => ({
        id: s.id,
        name: s.name,
        serviceIds: s.staff_services.map((row) => row.service_id),
      })),
      openWeekdays: [...openWeekdays].sort(),
    },
  };
}
