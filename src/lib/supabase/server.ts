import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { sessionCookieOptions } from "./session-options";

/** Acts as the signed-in person, so Row Level Security applies. */
export async function createSessionClient() {
  const cookieStore = await cookies();
  // The client reads the clock to check token expiry, which must not happen
  // while Next.js prerenders a page.
  await io();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Pages cannot write cookies; proxy.ts refreshes the session.
          }
        },
      },
    },
  );
}
