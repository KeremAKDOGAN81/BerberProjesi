import "server-only";
import { headers } from "next/headers";

/** The visitor's internet address, to limit how many codes they ask for. */
export async function visitorAddress(): Promise<string> {
  // Vercel sets this header itself, so visitors cannot fake their address.
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || "unknown";
}
