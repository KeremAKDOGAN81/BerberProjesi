import "server-only";
import { cache } from "react";
import { loadPanelSession } from "./panel-session";
import { createSessionClient } from "./supabase/server";

/** Who has the panel open. Asked once per request, by the menu and the page. */
export const openPanel = cache(async () => {
  const db = await createSessionClient();
  return { db, session: await loadPanelSession(db) };
});
