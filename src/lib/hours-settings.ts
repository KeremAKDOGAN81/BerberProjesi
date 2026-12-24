import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays,
  isCalendarDate,
  istanbulDate,
  istanbulInstant,
} from "./istanbul-time";
import type { OwnerClients } from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";
import {
  isClock,
  isUuid,
  refuse,
  type SettingsResult,
} from "./settings-result";

/** One weekday of a form. "default" is only for staff: the salon's hours. */
export type DayHours =
  | { mode: "default" | "off" }
  | { mode: "open"; from: string; to: string };

export type BreakSetting = {
  /** One row per weekday in the database, shown as one break. */
  ids: string[];
  weekdays: number[];
  from: string;
  to: string;
};
export type TimeOffSetting = { id: string; firstDay: string; lastDay: string };

export type HoursSettings = {
  /** Seven entries, Monday first. */
  week: DayHours[];
  breaks: BreakSetting[];
  /** Not finished yet, soonest first. */
  timeOff: TimeOffSetting[];
};

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
const MAX_DAYS_AHEAD = 365;

// Closing at midnight is 24:00 in the database but 00:00 in a time field.
const toField = (time: string) =>
  time.startsWith("24") ? "00:00" : time.slice(0, 5);
const toClosing = (time: string) => (time === "00:00" ? "24:00" : time);

/** Settings of one staff member, or of the salon when `staffId` is null. */
export async function loadHoursSettings(
  session: SupabaseClient,
  salonId: string,
  staffId: string | null,
  now = new Date(),
): Promise<HoursSettings> {
  const scoped = (table: string, columns: string) => {
    const query = session.from(table).select(columns).eq("salon_id", salonId);
    return staffId ? query.eq("staff_id", staffId) : query.is("staff_id", null);
  };
  const [hours, breaks, timeOff] = await Promise.all([
    staffId
      ? scoped("staff_hours", "weekday, is_off, opens_at, closes_at")
      : session
          .from("salon_hours")
          .select("weekday, opens_at, closes_at")
          .eq("salon_id", salonId),
    scoped("breaks", "id, weekday, starts_at, ends_at").order("weekday"),
    scoped("time_off", "id, starts_at, ends_at")
      .gt("ends_at", now.toISOString())
      .order("starts_at"),
  ]);
  if (hours.error || breaks.error || timeOff.error) {
    throw new Error("Could not load hours");
  }
  type HoursRow = {
    weekday: number;
    is_off?: boolean;
    opens_at: string;
    closes_at: string;
  };
  type RangeRow = {
    id: string;
    weekday: number;
    starts_at: string;
    ends_at: string;
  };
  const hoursRows = hours.data as unknown as HoursRow[];

  const groups = new Map<string, BreakSetting>();
  for (const row of breaks.data as unknown as RangeRow[]) {
    const [from, to] = [toField(row.starts_at), toField(row.ends_at)];
    const group = groups.get(from + to) ?? { ids: [], weekdays: [], from, to };
    group.ids.push(row.id);
    if (!group.weekdays.includes(row.weekday)) group.weekdays.push(row.weekday);
    groups.set(from + to, group);
  }

  return {
    week: WEEKDAYS.map((weekday): DayHours => {
      const row = hoursRows.find((r) => r.weekday === weekday);
      if (!row) return { mode: staffId ? "default" : "off" };
      if (row.is_off) return { mode: "off" };
      return {
        mode: "open",
        from: toField(row.opens_at),
        to: toField(row.closes_at),
      };
    }),
    breaks: [...groups.values()].sort((a, b) => a.from.localeCompare(b.from)),
    timeOff: (timeOff.data as unknown as RangeRow[]).map((row) => ({
      id: row.id,
      firstDay: istanbulDate(new Date(row.starts_at)),
      lastDay: istanbulDate(new Date(Date.parse(row.ends_at) - 1)),
    })),
  };
}

/** True for the salon itself and for its own staff. */
async function isInSalon(
  session: SupabaseClient,
  salonId: string,
  staffId: string | null,
): Promise<boolean> {
  if (staffId === null) return true;
  if (!isUuid(staffId)) return false;
  const { data, error } = await session
    .from("staff")
    .select("id")
    .eq("id", staffId)
    .eq("salon_id", salonId);
  if (error) throw new Error("Could not load staff");
  return data.length > 0;
}

export async function saveWeek(
  { session, db }: OwnerClients,
  staffId: string | null,
  week: DayHours[],
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!(await isInSalon(session, salonId, staffId))) return refuse("changed");
  if (!Array.isArray(week) || week.length !== 7) return refuse("invalid_request");

  const rows = [];
  for (const [index, day] of week.entries()) {
    const weekday = index + 1;
    if (day.mode === "open") {
      if (!isClock(day.from) || !isClock(day.to)) return refuse("invalid_time");
      const closes = toClosing(day.to);
      if (day.from >= closes) return refuse("invalid_time");
      rows.push({
        weekday,
        is_off: false,
        opens_at: day.from,
        closes_at: closes,
      });
    } else if (day.mode === "off") {
      // The salon is closed on days without a row.
      if (staffId) rows.push({ weekday, is_off: true });
    } else if (day.mode !== "default" || !staffId) {
      return refuse("invalid_request");
    }
  }

  const { error } = staffId
    ? await db.rpc("set_staff_hours", {
        p_salon_id: salonId,
        p_staff_id: staffId,
        p_hours: rows,
      })
    : await db.rpc("set_salon_hours", { p_salon_id: salonId, p_hours: rows });
  if (error) throw new Error(`Could not save hours (${error.code})`);
  return { ok: true };
}

export async function addBreak(
  { session }: Pick<OwnerClients, "session">,
  staffId: string | null,
  input: { weekdays: number[]; from: string; to: string },
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!(await isInSalon(session, salonId, staffId))) return refuse("changed");
  if (!Array.isArray(input.weekdays)) return refuse("invalid_request");
  const weekdays = WEEKDAYS.filter((day) => input.weekdays.includes(day));
  if (!weekdays.length) return refuse("invalid_days");
  if (!isClock(input.from) || !isClock(input.to) || input.from >= input.to) {
    return refuse("invalid_time");
  }
  const { error } = await session.from("breaks").insert(
    weekdays.map((weekday) => ({
      salon_id: salonId,
      staff_id: staffId,
      weekday,
      starts_at: input.from,
      ends_at: input.to,
    })),
  );
  if (error) throw new Error(`Could not add break (${error.code})`);
  return { ok: true };
}

export async function addTimeOff(
  { session }: Pick<OwnerClients, "session">,
  staffId: string | null,
  input: { firstDay: string; lastDay: string },
  now = new Date(),
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (!(await isInSalon(session, salonId, staffId))) return refuse("changed");
  const { firstDay, lastDay } = input;
  const today = istanbulDate(now);
  if (
    typeof firstDay !== "string" ||
    typeof lastDay !== "string" ||
    !isCalendarDate(firstDay) ||
    !isCalendarDate(lastDay) ||
    firstDay < today ||
    lastDay < firstDay ||
    lastDay > addDays(today, MAX_DAYS_AHEAD)
  ) {
    return refuse("invalid_date");
  }
  const starts_at = istanbulInstant(firstDay, 0).toISOString();
  const ends_at = istanbulInstant(addDays(lastDay, 1), 0).toISOString();
  const { error } = await session
    .from("time_off")
    .insert({ salon_id: salonId, staff_id: staffId, starts_at, ends_at });
  if (error) throw new Error(`Could not add time off (${error.code})`);

  // Existing appointments stay; the owner decides what happens to them.
  return {
    ok: true,
    affected: await countUpcoming(session, salonId, staffId, {
      from: starts_at > now.toISOString() ? starts_at : now.toISOString(),
      to: ends_at,
    }),
  };
}

export async function countUpcoming(
  session: SupabaseClient,
  salonId: string,
  staffId: string | null,
  range: { from: string; to?: string },
): Promise<number> {
  let query = session
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .eq("salon_id", salonId)
    .eq("kind", "appointment")
    .eq("status", "booked")
    .gte("starts_at", range.from);
  if (range.to) query = query.lt("starts_at", range.to);
  if (staffId) query = query.eq("staff_id", staffId);
  const { count, error } = await query;
  if (error) throw new Error("Could not count appointments");
  return count ?? 0;
}

export async function removeHoursEntries(
  { session }: Pick<OwnerClients, "session">,
  table: "breaks" | "time_off",
  ids: string[],
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (
    !["breaks", "time_off"].includes(table) ||
    !Array.isArray(ids) ||
    !ids.length ||
    !ids.every(isUuid)
  ) {
    return refuse("invalid_request");
  }
  const { data, error } = await session
    .from(table)
    .delete()
    .eq("salon_id", salonId)
    .in("id", ids)
    .select("id");
  if (error) throw new Error(`Could not remove entry (${error.code})`);
  return data.length ? { ok: true } : refuse("changed");
}
