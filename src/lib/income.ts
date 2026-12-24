import { istanbulInstant } from "./istanbul-time";
import type { OwnerClients } from "./owner-schedule";
import { loadOwnedSalonId } from "./panel-session";

export type IncomeLine = {
  id: string;
  name: string;
  visits: number;
  income: number;
};

export type IncomeReport = {
  total: number;
  visits: number;
  /** Booked in this month but not over yet, so not in the total. */
  upcoming: number;
  /** Largest first. Both follow the chosen filters. */
  byService: IncomeLine[];
  byStaff: IncomeLine[];
  /** What the filters offer: everything with an appointment this month. */
  services: { id: string; name: string }[];
  staff: { id: string; name: string }[];
};

type Row = {
  service_id: string;
  staff_id: string;
  visits: number;
  income: number;
  upcoming: number;
};

export const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(value);

/** "2026-12" and 1 give "2027-01". */
export function addMonths(month: string, count: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + count, 1))
    .toISOString()
    .slice(0, 7);
}

/** A month (YYYY-MM) of the signed-in owner's salon. Null for anyone else. */
export async function loadIncome(
  { session, db }: OwnerClients,
  month: string,
  filter: { serviceId?: string; staffId?: string } = {},
  now = new Date(),
): Promise<IncomeReport | null> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return null;
  if (!isMonth(month)) throw new Error("Not a month");

  // Prices are closed to signed-in accounts, hence the server's own client.
  const [income, services, staff] = await Promise.all([
    db.rpc("appointment_income", {
      p_salon_id: salonId,
      p_from: istanbulInstant(`${month}-01`, 0).toISOString(),
      p_to: istanbulInstant(`${addMonths(month, 1)}-01`, 0).toISOString(),
      p_now: now.toISOString(),
    }),
    session.from("services").select("id, name").eq("salon_id", salonId),
    session.from("staff").select("id, name").eq("salon_id", salonId),
  ]);
  if (income.error || services.error || staff.error) {
    throw new Error("Could not load income");
  }

  const all = income.data as Row[];
  const rows = all.filter(
    (row) =>
      (!filter.serviceId || row.service_id === filter.serviceId) &&
      (!filter.staffId || row.staff_id === filter.staffId),
  );
  const sum = (list: Row[], key: "visits" | "income" | "upcoming") =>
    // Added in kuruş, so that fractions stay exact.
    Math.round(list.reduce((n, row) => n + Number(row[key]) * 100, 0)) / 100;
  const lines = (
    people: { id: string; name: string }[],
    key: "service_id" | "staff_id",
  ): IncomeLine[] =>
    people
      .map(({ id, name }) => {
        const own = rows.filter((row) => row[key] === id);
        return { id, name, visits: sum(own, "visits"), income: sum(own, "income") };
      })
      .filter((line) => line.visits > 0)
      .sort((a, b) => b.income - a.income || a.name.localeCompare(b.name, "tr"));
  const present = (
    list: { id: string; name: string }[],
    key: "service_id" | "staff_id",
    chosen?: string,
  ) =>
    list
      .filter(
        ({ id }) => id === chosen || all.some((row) => row[key] === id),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "tr"));

  return {
    total: sum(rows, "income"),
    visits: sum(rows, "visits"),
    upcoming: sum(rows, "upcoming"),
    byService: lines(services.data, "service_id"),
    byStaff: lines(staff.data, "staff_id"),
    services: present(services.data, "service_id", filter.serviceId),
    staff: present(staff.data, "staff_id", filter.staffId),
  };
}
