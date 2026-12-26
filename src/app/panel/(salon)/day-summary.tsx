import type { ScheduleEntry } from "@/lib/day-schedule";
import { formatClock } from "@/lib/format";

type Card = { title: string; value: string; detail?: string };

/**
 * The day in one line. A phone leaves out who is next: the list below starts
 * with them.
 */
export function DaySummary({
  entries,
  isToday,
  now,
}: {
  /** Of everyone, in order of time. */
  entries: ScheduleEntry[];
  isToday: boolean;
  now: Date;
}) {
  const booked = entries.filter((entry) => entry.kind === "appointment");
  if (booked.length === 0) return null;
  const [count, ...times] = isToday
    ? todayCards(booked, now)
    : dayCards(booked);
  return (
    <dl className="rise-in mt-4 lg:mt-6 lg:grid lg:grid-cols-3 lg:overflow-clip lg:rounded-3xl lg:bg-surface lg:ring-1 lg:ring-line">
      {[count, ...times].map(({ title, value, detail }, index) => (
        <div
          key={title}
          className={
            index === 0
              ? "flex flex-wrap items-baseline justify-between gap-x-4 lg:block lg:bg-accent lg:px-7 lg:py-5 lg:text-white"
              : "hidden border-line px-7 py-5 last:border-l lg:block"
          }
        >
          <dt className={index === 0 ? "sr-only lg:not-sr-only" : "text-muted"}>
            {title}
          </dt>
          <dd className="font-display text-2xl leading-tight break-words lg:mt-0.5">
            {value}
          </dd>
          {detail && (
            <dd className={index === 0 ? "" : "text-muted"}>{detail}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

const total = (booked: ScheduleEntry[], detail: string): Card => ({
  title: "Toplam",
  value: `${booked.length} randevu`,
  detail,
});

function todayCards(booked: ScheduleEntry[], now: Date): Card[] {
  const isOver = (e: ScheduleEntry) => new Date(e.endsAt) <= now;
  const hasStarted = (e: ScheduleEntry) => new Date(e.startsAt) <= now;
  const missed = booked.filter((e) => e.status === "no_show").length;
  const came = booked.filter((e) => isOver(e) && e.status === "booked").length;
  const waiting = booked.filter((e) => !hasStarted(e));
  const seated = booked.filter(
    (e) => hasStarted(e) && !isOver(e) && e.status === "booked",
  );
  const [next] = waiting;
  return [
    total(
      booked,
      [
        came > 0 && `${came} bitti`,
        waiting.length > 0 && `${waiting.length} kaldı`,
        missed > 0 && `${missed} gelmedi`,
      ]
        .filter(Boolean)
        .join(", "),
    ),
    seated.length > 0
      ? {
          title: "Şu anda",
          value: seated.map((e) => e.customerName).join(", "),
          detail: `${formatClock(seated[0].endsAt)} ${seated.length > 1 ? "ilk bitiş" : "bitiş"}`,
        }
      : { title: "Şu anda", value: "Boş", detail: "Koltukta kimse yok" },
    next
      ? { title: "Sıradaki", ...startOf(next) }
      : { title: "Sıradaki", value: "Yok", detail: "Bugünlük bu kadar" },
  ];
}

function dayCards(booked: ScheduleEntry[]): Card[] {
  const people = new Set(booked.map((e) => e.staffId)).size;
  const last = booked.reduce((a, b) =>
    Date.parse(b.startsAt) >= Date.parse(a.startsAt) ? b : a,
  );
  return [
    total(booked, `${people} çalışanda`),
    { title: "İlk randevu", ...startOf(booked[0]) },
    { title: "Son randevu", ...startOf(last) },
  ];
}

const startOf = (entry: ScheduleEntry) => ({
  value: formatClock(entry.startsAt),
  detail: entry.customerName ?? undefined,
});
