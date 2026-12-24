/**
 * The session cookie is for our server only. httpOnly keeps it out of reach of
 * scripts, so there is no Supabase client in the browser.
 */
export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;
