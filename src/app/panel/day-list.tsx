import type { DaySchedule } from "@/lib/day-schedule";
import { formatClock, formatPhone } from "@/lib/format";
import { EntryActions } from "./entry-actions";

/** The day in time order. `now` marks who is in the chair. */
export function DayList({
  schedule,
  showStaff,
  canEdit,
  now,
}: {
  schedule: DaySchedule;
  showStaff: boolean;
  /** Only hides the buttons; the server checks the owner again. */
  canEdit: boolean;
  now: Date;
}) {
  if (schedule.entries.length === 0) {
    return <p className="text-lg">Bu günde randevu yok.</p>;
  }
  const staffName = (id: string) =>
    schedule.staff.find((s) => s.id === id)?.name;

  return (
    <ol className="space-y-3">
      {schedule.entries.map((entry) => {
        const isOver = new Date(entry.endsAt) <= now;
        const isNow = !isOver && new Date(entry.startsAt) <= now;
        const isBlock = entry.kind === "block";
        return (
          <li
            key={entry.id}
            aria-current={isNow ? "time" : undefined}
            className={`flex gap-4 rounded-xl px-4 py-3 ${
              isBlock ? "ring-1 ring-line" : "bg-surface"
            } ${isNow ? "ring-2 ring-accent" : isBlock ? "" : "ring-1 ring-line"} ${
              isOver ? "text-muted" : ""
            }`}
          >
            <p className="w-14 shrink-0">
              <span className="block text-lg font-semibold">
                {formatClock(entry.startsAt)}
              </span>
              <span className="text-muted">{formatClock(entry.endsAt)}</span>
            </p>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold break-words">
                {isBlock ? "Kapalı" : entry.customerName}
              </p>
              {entry.serviceName && <p>{entry.serviceName}</p>}
              {showStaff && (
                <p className="text-muted">{staffName(entry.staffId)}</p>
              )}
              {entry.status === "no_show" && (
                <p className="font-semibold text-danger">Gelmedi</p>
              )}
              {entry.phone && (
                <a
                  href={`tel:${entry.phone}`}
                  className="-ml-2 inline-flex min-h-12 items-center px-2 font-semibold text-accent underline underline-offset-4"
                >
                  {formatPhone(entry.phone)}
                </a>
              )}
              {canEdit && (
                <EntryActions
                  id={entry.id}
                  isBlock={isBlock}
                  isNoShow={entry.status === "no_show"}
                  hasStarted={isNow || isOver}
                />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
