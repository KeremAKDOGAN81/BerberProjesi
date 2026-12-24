// Applies supabase/migrations to the database in .env.local.
// Usage: npm run db:push -- [--dry-run] [--include-seed] [--yes]
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing in .env.local");
  process.exit(1);
}

// The Supabase CLI rejects passwords with unescaped characters such as "%".
function escapePassword(connectionString) {
  const match = connectionString.match(/^(postgres(?:ql)?:\/\/[^:]+:)(.*)(@[^@]+)$/);
  if (!match) return connectionString;
  let password = match[2];
  try {
    password = decodeURIComponent(password);
  } catch {
    // Not percent-encoded: use it as typed.
  }
  return match[1] + encodeURIComponent(password) + match[3];
}

const result = spawnSync(
  process.execPath,
  [
    "node_modules/supabase/dist/supabase.js",
    "db",
    "push",
    `--remote=${escapePassword(url)}`,
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
