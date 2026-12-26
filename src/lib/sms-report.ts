import { istanbulDate } from "./istanbul-time";
import { addMonths, isMonth } from "./income";
import type { OwnerClients } from "./owner-schedule";
import { refuse, type SettingsResult } from "./settings-result";
import { isSiteAdmin } from "./site-admin";
import type { SmsKind } from "./sms-usage";

export type SmsCounts = Partial<Record<SmsKind, number>>;
export type SmsReport = {
  /** Everything below added up. */
  total: number;
  /** Most first. Only those with any. */
  salons: { id: string; name: string; total: number; counts: SmsCounts }[];
  /** What belongs to no salon. */
  site: { total: number; counts: SmsCounts };
  today: { sent: number; limit: number };
};

export const MAX_DAILY_SMS = 100_000;

type Row = { salon_id: string | null; kind: SmsKind; sent: number };
const add = (rows: Row[]) => rows.reduce((sum, row) => sum + row.sent, 0);

/** A month (YYYY-MM) of all salons, or null for anyone but an administrator. */
export async function loadSmsReport(
  { session, db }: OwnerClients,
  month: string,
  now = new Date(),
): Promise<SmsReport | null> {
  if (!(await isSiteAdmin(session))) return null;
  if (!isMonth(month)) throw new Error("Not a month");
  const today = istanbulDate(now);
  const [totals, salons, settings, sentToday] = await Promise.all([
    db.rpc("sms_totals", {
      p_from: `${month}-01`,
      p_to: `${addMonths(month, 1)}-01`,
    }),
    db.from("salons").select("id, name"),
    db.from("sms_settings").select("daily_limit").single(),
    db.from("sms_usage").select("sent").eq("day", today),
  ]);
  if (totals.error || salons.error || settings.error || sentToday.error) {
    throw new Error("Could not load SMS report");
  }

  const names = new Map(salons.data.map((s) => [s.id as string, s.name]));
  const rows = totals.data as Row[];
  const summary = (own: Row[]) => ({
    total: add(own),
    counts: Object.fromEntries(own.map((row) => [row.kind, row.sent])),
  });
  return {
    total: add(rows),
    salons: [...Map.groupBy(rows, (row) => row.salon_id)]
      .flatMap(([id, own]) =>
        id
          ? { id, name: (names.get(id) as string) ?? "?", ...summary(own) }
          : [],
      )
      .filter(({ total }) => total > 0)
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "tr")),
    site: summary(rows.filter((row) => row.salon_id === null)),
    today: {
      sent: sentToday.data.reduce((sum, row) => sum + row.sent, 0),
      limit: settings.data.daily_limit,
    },
  };
}

/** The most SMS the whole site may send in one day. */
export async function setDailySmsLimit(
  { session, db }: OwnerClients,
  limit: number,
): Promise<SettingsResult> {
  if (!(await isSiteAdmin(session))) return refuse("not_allowed");
  if (!Number.isInteger(limit) || limit < 0 || limit > MAX_DAILY_SMS) {
    return refuse("invalid_sms_limit");
  }
  const { error } = await db
    .from("sms_settings")
    .update({ daily_limit: limit })
    .eq("id", true);
  if (error) throw new Error(`Could not save SMS limit (${error.code})`);
  return { ok: true };
}
