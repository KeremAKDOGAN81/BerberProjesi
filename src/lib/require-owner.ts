import "server-only";
import { redirect } from "next/navigation";
import { openPanel } from "./open-panel";

/** For pages only the owner may open. Sends everyone else away. */
export async function requireOwner() {
  const { db, session } = await openPanel();
  const member = session?.member;
  if (member?.role !== "owner") redirect("/panel");
  return { db, member };
}
