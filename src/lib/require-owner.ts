import "server-only";
import { redirect } from "next/navigation";
import { loadPanelSession } from "./panel-session";
import { createSessionClient } from "./supabase/server";

/** For pages only the owner may open. Sends everyone else away. */
export async function requireOwner() {
  const db = await createSessionClient();
  const member = (await loadPanelSession(db))?.member;
  if (member?.role !== "owner") redirect("/panel");
  return { db, member };
}
