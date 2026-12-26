import type { SupabaseClient } from "@supabase/supabase-js";
import type { SalonContact } from "./salon-contact";
import {
  isSubscribed,
  subscriptionColumns,
  type SubscriptionRow,
} from "./subscription";

export type SalonPageData = {
  name: string;
  contact: SalonContact;
  services: {
    id: string;
    name: string;
    durationMinutes: number;
    price: number;
  }[];
  staff: { id: string; name: string; serviceIds: string[] }[];
  /** Weekdays (1 = Monday) on which at least someone may work. */
  openWeekdays: number[];
  /** The salon's own opening hours. */
  hours: { weekday: number; from: string; to: string }[];
};

type SalonRow = SalonContact &
  SubscriptionRow & {
    name: string;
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
      role: "owner" | "employee";
      is_active: boolean;
      is_bookable: boolean;
      staff_services: { service_id: string }[];
      staff_hours: { weekday: number; is_off: boolean }[];
    }[];
    salon_hours: { weekday: number; opens_at: string; closes_at: string }[];
  };

export type SalonPage =
  | { status: "not_found" }
  | { status: "closed"; name: string; contact: SalonContact }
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
      `name, phone, address, instagram, ${subscriptionColumns},
       services(id, name, duration_minutes, price, is_active),
       staff(id, name, role, is_active, is_bookable,
         staff_services(service_id), staff_hours(weekday, is_off)),
       salon_hours(weekday, opens_at, closes_at)`,
    )
    .eq("slug", slug)
    .maybeSingle<SalonRow>();
  if (error) throw new Error("Could not load salon", { cause: error });
  if (!data) return { status: "not_found" };
  const contact: SalonContact = {
    phone: data.phone,
    address: data.address,
    instagram: data.instagram,
  };
  if (!isSubscribed(data)) {
    return { status: "closed", name: data.name, contact };
  }

  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, "tr");
  // The owner comes first; the page is not told why.
  const staff = data.staff
    .filter((s) => s.is_active && s.is_bookable)
    .sort(
      (a, b) =>
        Number(b.role === "owner") - Number(a.role === "owner") || byName(a, b),
    );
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
      contact,
      services: data.services
        .filter((s) => s.is_active && offered.has(s.id))
        .sort((a, b) => a.price - b.price || byName(a, b))
        .map((s) => ({
          id: s.id,
          name: s.name,
          durationMinutes: s.duration_minutes,
          price: s.price,
        })),
      staff: staff.map((s) => ({
        id: s.id,
        name: s.name,
        serviceIds: s.staff_services.map((row) => row.service_id),
      })),
      openWeekdays: [...openWeekdays].sort(),
      hours: data.salon_hours
        .sort((a, b) => a.weekday - b.weekday)
        .map((h) => ({
          weekday: h.weekday,
          from: h.opens_at.slice(0, 5),
          // Midnight is stored as 24:00.
          to: h.closes_at.slice(0, 5).replace("24:00", "00:00"),
        })),
    },
  };
}

/**
 * The addresses of the salons search engines hear about: those that take
 * appointments and have written down where they are. Leaves out salons that
 * are still being set up or only tried out.
 */
export async function loadListedSalons(db: SupabaseClient): Promise<string[]> {
  const { data, error } = await db
    .from("salons")
    .select(`slug, ${subscriptionColumns}`)
    .not("address", "is", null)
    .order("slug")
    .overrideTypes<({ slug: string } & SubscriptionRow)[], { merge: false }>();
  if (error) throw new Error("Could not load salons");
  return data.filter((salon) => isSubscribed(salon)).map(({ slug }) => slug);
}
