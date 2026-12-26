"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { emptySpots } from "@/lib/availability";
import type {
  CustomerHistories,
  CustomerHistory,
} from "@/lib/customer-history";
import type { DaySchedule, ScheduleEntry } from "@/lib/day-schedule";
import { formatClock, formatPhone } from "@/lib/format";
import { istanbulDate, istanbulInstant } from "@/lib/istanbul-time";
import { Icon, Initials } from "@/components/icons";
import { addAppointmentLink } from "./add-appointment-link";
import { awayText } from "./away-text";
import { CustomerNote } from "./customer-note";
import { EntryActions } from "./entry-actions";

const PIXELS_PER_MINUTE = 1.6;
const DAY = 24 * 60;

export type OpenHours = { from: number; to: number };

/**
 * The day on a computer: a column for each person, so free time shows as
 * empty space. Phones get the list instead.
 */
export function DayBoard({
  schedule: { staff, entries },
  histories = {},
  date,
  hours,
  canEdit,
  bookable = [],
  highlightId,
  now,
}: {
  schedule: DaySchedule;
  /** Only for the owner. */
  histories?: CustomerHistories;
  date: string;
  /** When the salon is open, in minutes of the day. */
  hours: OpenHours;
  /** Only hides the buttons; the server checks the owner again. */
  canEdit: boolean;
  /** Whose empty hours lead to a new appointment. */
  bookable?: string[];
  /** The entry this is about; it stands out from the rest. */
  highlightId?: string;
  now: Date;
}) {
  const [openId, setOpenId] = useState<string>();
  const midnight = istanbulInstant(date, 0).getTime();
  const minute = (instant: string) =>
    Math.min(Math.max((Date.parse(instant) - midnight) / 60_000, 0), DAY);

  // Whole hours that hold everything on this day.
  const first =
    Math.floor(
      Math.min(hours.from, ...entries.map((e) => minute(e.startsAt))) / 60,
    ) * 60;
  const last =
    Math.ceil(
      Math.max(hours.to, ...entries.map((e) => minute(e.endsAt))) / 60,
    ) * 60;
  const place = (at: number) => (at - first) * PIXELS_PER_MINUTE;
  const lines = Array.from(
    { length: (last - first) / 60 + 1 },
    (_, i) => first + i * 60,
  );
  const current = (now.getTime() - midnight) / 60_000;
  const isCrowded = staff.length > 3;
  const minWidth = `${staff.length * 9 + 4}rem`;

  const detailFor = ({ id, away }: DaySchedule["staff"][number]) => {
    const count = entries.filter(
      (e) => e.staffId === id && e.kind === "appointment",
    ).length;
    const appointments = count ? `${count} randevu` : "Randevu yok";
    if (!away) return appointments;
    return count ? `${awayText[away]}, ${appointments}` : awayText[away];
  };

  const spotsFor = (staffId: string) =>
    emptySpots(
      first,
      last,
      entries
        .filter((e) => e.staffId === staffId)
        .map((e) => ({ from: minute(e.startsAt), to: minute(e.endsAt) })),
    ).map((spot) => ({
      ...spot,
      time: formatClock(istanbulInstant(date, spot.from).toISOString()),
    }));

  return (
    <div className={isCrowded ? "overflow-x-auto pb-48" : undefined}>
      <div className="flex border-b border-line pb-4" style={{ minWidth }}>
        <div className="w-14 shrink-0" />
        {staff.map((person) => (
          <div
            key={person.id}
            className="flex min-w-0 flex-1 items-center gap-3 px-2"
          >
            <Initials name={person.name} />
            <div className="min-w-0">
              <h3 className="text-lg leading-tight font-bold break-words">
                {person.name}
              </h3>
              <p className="text-muted">{detailFor(person)}</p>
            </div>
          </div>
        ))}
      </div>
      <div
        className="relative mt-5 flex"
        style={{ height: place(last), minWidth }}
      >
        {lines.map((at) => (
          <div
            key={at}
            aria-hidden
            className="absolute inset-x-0 border-t border-line"
            style={{ top: place(at) }}
          >
            <span className="absolute -top-3 bg-surface pr-3 text-muted">
              {String(at / 60).padStart(2, "0")}:00
            </span>
          </div>
        ))}
        {/* Before the entries, so it passes behind them. */}
        {date === istanbulDate(now) && current >= first && current <= last && (
          <div
            aria-hidden
            className="pointer-events-none absolute right-0 left-14 border-t-2 border-accent"
            style={{ top: place(current) }}
          >
            <span className="absolute -top-[7px] -left-1.5 live size-3 rounded-full bg-accent" />
          </div>
        )}
        <div className="w-14 shrink-0" />
        {staff.map((person) => (
          <ol
            key={person.id}
            aria-label={person.name}
            className={`relative min-w-0 flex-1 border-l border-line ${person.away ? "hatched" : ""}`}
          >
            {!person.away &&
              bookable.includes(person.id) &&
              spotsFor(person.id).map(({ from, to, time }) => (
                <li
                  key={from}
                  className="absolute inset-x-1"
                  style={{ top: place(from), height: place(to) - place(from) }}
                >
                  <Link
                    href={addAppointmentLink(date, person.id, time)}
                    transitionTypes={["forward"]}
                    aria-label={`${person.name}, ${time}, randevu ekle`}
                    className="flex h-full items-center gap-2 overflow-hidden rounded-xl bg-surface px-3 font-semibold text-accent opacity-0 ring-1 ring-accent hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Icon name="plus" className="size-4 shrink-0" />
                    {time}
                  </Link>
                </li>
              ))}
            {entries
              .filter((entry) => entry.staffId === person.id)
              .map((entry, index) => {
                const top = place(minute(entry.startsAt));
                return (
                  <BoardEntry
                    key={entry.id}
                    entry={entry}
                    history={histories[entry.id]}
                    index={index}
                    top={top}
                    height={place(minute(entry.endsAt)) - top}
                    now={now}
                    canEdit={canEdit}
                    isHighlighted={entry.id === highlightId}
                    isOpen={entry.id === openId}
                    onToggle={() =>
                      setOpenId(entry.id === openId ? undefined : entry.id)
                    }
                  />
                );
              })}
          </ol>
        ))}
      </div>
    </div>
  );
}

/** Opens in place to show the phone number and what can be done. */
function BoardEntry({
  entry,
  history,
  index,
  top,
  height,
  now,
  canEdit,
  isHighlighted,
  isOpen,
  onToggle,
}: {
  entry: ScheduleEntry;
  history?: CustomerHistory;
  /** Its place in the column. */
  index: number;
  top: number;
  height: number;
  now: Date;
  canEdit: boolean;
  isHighlighted: boolean;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const isOver = new Date(entry.endsAt) <= now;
  const isNow = !isOver && new Date(entry.startsAt) <= now;
  const isBlock = entry.kind === "block";
  const hasMore = canEdit || entry.phone !== null;
  const color = isOpen
    ? "z-10 bg-surface ring-2 ring-accent"
    : isBlock
      ? "hatched"
      : isNow || isHighlighted
        ? "bg-accent text-white"
        : isOver
          ? "bg-accent-soft text-muted"
          : "bg-accent-soft";
  const summary = (
    <span className="flex h-full flex-wrap content-start gap-x-2 overflow-hidden px-3 py-1 leading-5">
      <span className="w-full truncate font-semibold">
        {isBlock ? "Kapalı" : entry.customerName}
      </span>
      <span>
        {formatClock(entry.startsAt)} - {formatClock(entry.endsAt)}
      </span>
      {entry.serviceName && <span>{entry.serviceName}</span>}
      {entry.status === "no_show" && (
        <span
          className={`font-semibold ${isNow && !isOpen ? "" : "text-danger"}`}
        >
          Gelmedi
        </span>
      )}
    </span>
  );
  return (
    <li
      aria-current={isNow ? "time" : undefined}
      data-highlight={isHighlighted || undefined}
      className={`absolute inset-x-1 rounded-xl transition-shadow ${color} ${isHighlighted ? "" : "board-entry"}`}
      style={
        {
          top,
          [isOpen ? "minHeight" : "height"]: height,
          "--n": index,
        } as CSSProperties
      }
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) onToggle();
      }}
    >
      {hasMore ? (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className={`block w-full rounded-xl text-left ${
            isOpen ? "" : "h-full hover:ring-2 hover:ring-accent"
          }`}
        >
          {summary}
        </button>
      ) : (
        summary
      )}
      {isOpen && (
        <div className="arrive px-3 pb-3">
          {entry.phone && (
            <a
              href={`tel:${entry.phone}`}
              className="flex min-h-10 items-center font-semibold text-accent underline underline-offset-4"
            >
              {formatPhone(entry.phone)}
            </a>
          )}
          <CustomerNote history={history} now={now} />
          {canEdit && <EntryActions entry={entry} now={now} />}
        </div>
      )}
    </li>
  );
}
