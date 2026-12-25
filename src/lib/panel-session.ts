import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isSubscribed,
  subscriptionColumns,
  type SubscriptionRow,
} from "./subscription";

export type PanelSession = {
  userId: string;
  isSiteAdmin: boolean;
  /** Null when the login is not (or no longer) tied to an active salon job. */
  member: {
    staffId: string;
    name: string;
    role: "owner" | "employee";
    salon: {
      id: string;
      name: string;
      slug: string;
      /** False also when the last paid day has passed. */
      subscriptionActive: boolean;
      subscriptionEndsOn: string | null;
    };
  } | null;
};

type StaffRow = {
  id: string;
  name: string;
  role: "owner" | "employee";
  salons: { id: string; name: string; slug: string } & SubscriptionRow;
};

/**
 * Who is signed in, read fresh from the database under their own rights.
 * Null when nobody is.
 */
export async function loadPanelSession(
  session: SupabaseClient,
): Promise<PanelSession | null> {
  // getClaims verifies the token; the cookie alone proves nothing.
  const { data } = await session.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return null;

  const [staff, admins] = await Promise.all([
    session
      .from("staff")
      .select(
        `id, name, role, salons(id, name, slug, ${subscriptionColumns})`,
      )
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("created_at")
      .limit(1)
      .maybeSingle<StaffRow>(),
    session.from("site_admins").select("user_id").eq("user_id", userId),
  ]);
  if (staff.error || admins.error) throw new Error("Could not load session");

  return {
    userId,
    isSiteAdmin: admins.data.length > 0,
    member: staff.data && {
      staffId: staff.data.id,
      name: staff.data.name,
      role: staff.data.role,
      salon: {
        id: staff.data.salons.id,
        name: staff.data.salons.name,
        slug: staff.data.salons.slug,
        subscriptionActive: isSubscribed(staff.data.salons),
        subscriptionEndsOn: staff.data.salons.subscription_ends_on,
      },
    },
  };
}

/** The salon the signed-in person owns, or null for everyone else. */
export async function loadOwnedSalonId(
  session: SupabaseClient,
): Promise<string | null> {
  const member = (await loadPanelSession(session))?.member;
  return member?.role === "owner" ? member.salon.id : null;
}
