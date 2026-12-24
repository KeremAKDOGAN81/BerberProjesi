// Gives a phone number access to the panel. Run by hand by the site owner.
//   npm run login:add -- 05XXXXXXXXX --staff <staff id>
//   npm run login:add -- 05XXXXXXXXX --admin
import { createClient } from "@supabase/supabase-js";
import { givePanelAccess } from "../src/lib/panel-account.ts";

const [phone, kind, staffId] = process.argv.slice(2);
const role =
  kind === "--admin"
    ? { siteAdmin: true as const }
    : kind === "--staff" && staffId
      ? { staffId }
      : null;
if (!phone || !role) {
  console.error("Usage: npm run login:add -- <phone> --staff <id> | --admin");
  process.exit(1);
}

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
await givePanelAccess(db, phone, role);
console.log("Tamam: bu numara artık panele girebilir.");
