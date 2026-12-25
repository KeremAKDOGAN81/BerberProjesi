import Link from "next/link";
import type { DaySchedule } from "@/lib/day-schedule";

/** Warns the owner of customers who will come while nobody is there. */
export function LeaveNotice({
  schedule: { staff, entries },
  now,
}: {
  schedule: DaySchedule;
  now: Date;
}) {
  const waiting = entries.filter(
    (entry) =>
      entry.kind === "appointment" &&
      entry.status === "booked" &&
      new Date(entry.startsAt) > now,
  );
  const people = staff.flatMap(({ id, name, away }) => {
    const count = waiting.filter((entry) => entry.staffId === id).length;
    return away && count ? { name, count } : [];
  });
  if (people.length === 0) return null;
  const count = people.reduce((sum, person) => sum + person.count, 0);
  return (
    <Link
      href="/panel/izinli-randevular"
      transitionTypes={["forward"]}
      className="slide-on mt-5 flex min-h-14 items-center justify-between gap-4 rounded-2xl bg-surface px-5 py-3 ring-1 ring-danger hover:ring-2"
    >
      <span className="font-semibold text-danger">
        {people.length === 1
          ? `${people[0].name} bu gün yok ama ${count} randevusu duruyor.`
          : `Bu gün olmayan çalışanların ${count} randevusu duruyor.`}
      </span>
      <span className="shrink-0 font-semibold text-accent">Bak</span>
    </Link>
  );
}
