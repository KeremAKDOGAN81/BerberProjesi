import type { ReactNode } from "react";
import { CallLink } from "@/components/call-link";
import { Chevron, Icon } from "@/components/icons";
import type {
  CustomerHistories,
  CustomerHistory,
} from "@/lib/customer-history";
import type { DaySchedule, ScheduleEntry } from "@/lib/day-schedule";
import { formatClock } from "@/lib/format";
import { CustomerNote } from "./customer-note";
import { EntryActions } from "./entry-actions";
import { FoldedPart } from "./folded-part";

/**
 * The day in time order, a line for each entry. `now` marks who is in the
 * chair. What is over folds away, so the day starts where the salon is.
 */
export function DayList({
  schedule,
  histories = {},
  showStaff,
  canEdit,
  isLeaveList = false,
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
  const line = (entry: ScheduleEntry) => (
    <Line
      key={entry.id}
      entry={entry}
      staffName={showStaff ? staffName(entry.staffId) : undefined}
      history={histories[entry.id]}
      canEdit={canEdit}
      isLeaveList={isLeaveList}
      isHighlighted={entry.id === highlightId}
      now={now}
    />
  );

  const isOver = (entry: ScheduleEntry) => new Date(entry.endsAt) <= now;
  const over = schedule.entries.filter(isOver);
  const ahead = schedule.entries.filter((entry) => !isOver(entry));
  if (over.length === 0 || ahead.length === 0) {
    return (
      <ol className="sheet stagger [--wait:0.1s]">
        {schedule.entries.map(line)}
      </ol>
    );
  }
  const count = over.filter((entry) => entry.kind === "appointment").length;
  return (
    <>
      <FoldedPart
        title="Geçen saatler"
        detail={count > 0 ? `${count} randevu` : undefined}
      >
        <ol className="divide-y divide-line border-t border-line">
          {over.map(line)}
        </ol>
      </FoldedPart>
      <ol className="sheet stagger [--wait:0.1s]">{ahead.map(line)}</ol>
    </>
  );
}

/** One entry. The owner opens it for the number and what can be done. */
function Line({
  entry,
  staffName,
  history,
  canEdit,
  isLeaveList,
  isHighlighted,
  now,
}: {
  entry: ScheduleEntry;
  staffName?: string;
  history?: CustomerHistory;
  canEdit: boolean;
  isLeaveList: boolean;
  isHighlighted: boolean;
  now: Date;
}) {
  const isOver = new Date(entry.endsAt) <= now;
  const isNow = !isOver && new Date(entry.startsAt) <= now;
  const isBlock = entry.kind === "block";
  const canCall = canEdit && entry.phone !== null;

  const summary = (end?: ReactNode) => (
    <>
      <span className="w-20 shrink-0 py-3 pl-4">
        <span className="block text-lg leading-snug font-semibold">
          {formatClock(entry.startsAt)}
        </span>
        <span className="opacity-85">
          {isNow ? "Şimdi" : formatClock(entry.endsAt)}
        </span>
      </span>
      <span
        className={`min-w-0 flex-1 self-stretch border-l-2 py-3 pl-4 ${
          isNow || isHighlighted ? "border-current/40" : "border-accent/30"
        } ${canCall ? "pr-14" : "pr-2"}`}
      >
        <span className="block text-lg leading-snug font-semibold break-words">
          {isBlock ? "Kapalı" : entry.customerName}
        </span>
        {(entry.serviceName || staffName) && (
          <span className="block break-words opacity-85">
            {[entry.serviceName, staffName].filter(Boolean).join(", ")}
          </span>
        )}
        {isNow && (
          <span className="block opacity-85">
            {formatClock(entry.endsAt)} bitiş
          </span>
        )}
        {entry.status === "no_show" && (
          <span className={`block font-semibold ${isNow ? "" : "text-danger"}`}>
            Gelmedi
          </span>
        )}
        {!canEdit && entry.phone && (
          <span className="mt-2 block">
            <CallLink phone={entry.phone} />
          </span>
        )}
      </span>
      {end}
    </>
  );

  return (
    <li
      aria-current={isNow ? "time" : undefined}
      data-highlight={isHighlighted || undefined}
      className={`relative transition-colors ${
        isHighlighted
          ? "bg-accent text-white"
          : isBlock
            ? "hatched"
            : isNow
              ? "bg-accent text-white has-[details[open]]:bg-accent-soft has-[details[open]]:text-foreground"
              : ""
      } ${isOver ? "text-muted" : ""}`}
    >
      {canEdit ? (
        <details className="unfold group" open={isLeaveList || undefined}>
          <summary className="flex cursor-pointer list-none items-start [&::-webkit-details-marker]:hidden">
            {summary(
              <Chevron className="mt-[29px] mr-4 rotate-90 opacity-70 transition-transform group-open:-rotate-90 motion-reduce:transition-none" />,
            )}
          </summary>
          <div className="px-4 pb-4 text-foreground">
            {entry.phone && <CallLink phone={entry.phone} />}
            <CustomerNote history={history} now={now} />
            <EntryActions
              entry={entry}
              now={now}
              from={isLeaveList ? "izin" : undefined}
            />
          </div>
        </details>
      ) : (
        <div className="flex">{summary()}</div>
      )}
      {canCall && (
        <a
          href={`tel:${entry.phone}`}
          aria-label={`${entry.customerName}, ara`}
          className={`absolute top-3 right-9 flex size-12 items-center justify-center rounded-full ${isNow ? "" : "text-accent"}`}
        >
          <Icon name="phone" className="size-5" />
        </a>
      )}
    </li>
  );
}
