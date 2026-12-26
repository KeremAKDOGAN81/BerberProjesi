import type { CustomerHistories } from "@/lib/customer-history";
import type { DaySchedule } from "@/lib/day-schedule";
import { formatClock, formatPhone } from "@/lib/format";
import { CustomerNote } from "./customer-note";
import { EntryActions } from "./entry-actions";

/** The day in time order. `now` marks who is in the chair. */
export function DayList({
  schedule,
  histories = {},
  showStaff,
  canEdit,
  isLeaveList,
  highlightId,
  now,
}: {
  schedule: DaySchedule;
  /** Only for the owner. */
  histories?: CustomerHistories;
  showStaff: boolean;
  /** Only hides the buttons; the server checks the owner again. */
  canEdit: boolean;
  /** Not a day of the calendar but what needs another one. */
  isLeaveList?: boolean;
  /** The entry this is about; it stands out from the rest. */
  highlightId?: string;
  now: Date;
}) {
  if (schedule.entries.length === 0) {
    return <p className="text-lg text-muted">Bu kişinin randevusu yok.</p>;
  }
  const staffName = (id: string) =>
    schedule.staff.find((s) => s.id === id)?.name;

  return (
    <ol className="sheet stagger [--wait:0.1s]">
      {schedule.entries.map((entry) => {
        const isOver = new Date(entry.endsAt) <= now;
        const isNow = !isOver && new Date(entry.startsAt) <= now;
        const isBlock = entry.kind === "block";
        const isHighlighted = entry.id === highlightId;
        return (
          <li
            key={entry.id}
            aria-current={isNow ? "time" : undefined}
            data-highlight={isHighlighted || undefined}
            className={`flex ${
              isHighlighted
                ? "on-blue bg-accent text-white"
                : isBlock
                  ? "hatched"
                  : isNow
                    ? "bg-accent-soft"
                    : ""
            } ${
              isOver ? "text-muted" : ""
            }`}
          >
            <p className="w-20 shrink-0 py-3 pl-4">
              <span className="block text-lg font-semibold">
                {formatClock(entry.startsAt)}
              </span>
              <span className="text-muted">{formatClock(entry.endsAt)}</span>
              {isNow && (
                <span className="flex items-center gap-2 font-semibold text-accent">
                  Şimdi
                  <span className="live size-2 rounded-full bg-accent" />
                </span>
              )}
            </p>
            <div
              className={`min-w-0 flex-1 border-l-2 px-4 py-3 ${
                isHighlighted
                  ? "border-white/40"
                  : isNow
                    ? "border-accent"
                    : "border-accent/30"
              }`}
            >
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
              <CustomerNote history={histories[entry.id]} now={now} />
              {canEdit && (
                <EntryActions
                  entry={entry}
                  now={now}
                  from={isLeaveList ? "izin" : undefined}
                />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
