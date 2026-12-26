"use client";

import {
  Suspense,
  use,
  ViewTransition,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Initials } from "@/components/icons";
import { Scene } from "@/components/motion";
import { formatClock, formatDay, weekdayNames } from "@/lib/format";
import { addDays, istanbulDate } from "@/lib/istanbul-time";
import type { NextFreeTimes } from "@/lib/next-free-times";
import type { SalonPageData } from "@/lib/salon-page";

type Times = Promise<NextFreeTimes>;

// Calendar days have no time zone; they are handled as UTC midnights.
const shortDay = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

function dayName(time: string, today: string, isShort = false) {
  const day = istanbulDate(new Date(time));
  if (day === today) return "Bugün";
  if (day === addDays(today, 1)) return "Yarın";
  return isShort
    ? shortDay.format(new Date(`${day}T00:00:00Z`))
    : formatDay(day);
}

const timeLabel = (time: string, today: string) =>
  `${dayName(time, today)} ${formatClock(time)}`;

/** The first thing a customer sees: whose shop it is and how soon to come. */
export function Welcome({
  name,
  today,
  times,
  onStart,
  again,
}: {
  name: string;
  today: string;
  times?: Times;
  onStart: () => void;
  /** The way to what was booked here last. */
  again?: { text: string; onChoose: () => void } | null;
}) {
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
  return (
    <header>
      <ViewTransition name="salon-name" share="morph-text" default="none">
        <h1
          className="shop-name w-fit max-w-full font-display leading-none break-words"
          style={
            { "--letters": (longestWord * 0.68).toFixed(2) } as CSSProperties
          }
        >
          {name}
        </h1>
      </ViewTransition>
      <Scene>
        <p className="rise-in mt-4 text-lg text-muted lg:mt-6 lg:text-2xl">
          Sıra beklemeyin. Saatinizi seçin, gelin.
        </p>
        <div className="rise-in mt-8 [--wait:0.1s] lg:mt-12 lg:max-w-md">
          <div className="min-h-20">
            {times && (
              <Suspense>
                <SoonestTime today={today} times={times} />
              </Suspense>
            )}
          </div>
          <button
            type="button"
            onClick={onStart}
            className="mt-5 min-h-14 w-full rounded-full bg-white px-6 text-lg font-bold text-accent hover:bg-accent-soft lg:mt-8"
          >
            Randevu al
          </button>
          {again && (
            <button
              type="button"
              onClick={again.onChoose}
              className="arrive mt-3 min-h-14 w-full rounded-3xl px-6 py-2 leading-tight ring-1 ring-white hover:bg-white/10"
            >
              Geçen seferki gibi
              <strong className="mt-0.5 block text-lg leading-tight break-words">
                {again.text}
              </strong>
            </button>
          )}
        </div>
      </Scene>
    </header>
  );
}

function SoonestTime({ today, times }: { today: string; times: Times }) {
  const [soonest] = Object.values(use(times)).sort();
  const [label, value] = soonest
    ? ["En yakın boş saat", timeLabel(soonest, today)]
    : ["Randevu", "Gününüzü seçin"];
  return (
    <p>
      {label}
      <strong className="late font-display block text-4xl lg:text-5xl leading-tight text-balance">
        {value}
      </strong>
    </p>
  );
}

/** The team. Choosing someone starts a booking with them. */
export function Team({
  salon,
  today,
  times,
  chosenId,
  onChoose,
}: {
  salon: SalonPageData;
  today: string;
  times?: Times;
  chosenId?: string;
  onChoose: (staffId: string, time?: string) => void;
}) {
  const team = salon.staff.filter((s) => s.serviceIds.length > 0);
  if (team.length === 0) return null;
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl">Ekipten birini seçin</h2>
      <p className="mt-1 text-lg text-muted">
        Sağdaki, o kişinin ilk boş saatidir.
      </p>
      <ul className="sheet stagger mt-4 [--wait:0.3s]">
        {team.map((person) => {
          const isChosen = person.id === chosenId;
          const row = (time?: string) => (
            <button
              type="button"
              onClick={() => onChoose(person.id, time)}
              aria-label={
                time
                  ? `${person.name}, ilk boş saat ${timeLabel(time, today)}`
                  : `${person.name} ile randevu al`
              }
              className={`slide-on flex min-h-20 w-full items-center gap-4 px-4 py-3 text-left lg:px-6 ${
                isChosen
                  ? "bg-accent text-white"
                  : "hover:bg-accent-soft active:bg-accent-soft"
              }`}
            >
              <Initials name={person.name} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-tight font-bold break-words lg:text-xl">
                  {person.name}
                </span>
                <span className={isChosen ? "" : "text-muted"}>
                  {servicesOf(person, salon.services)}
                </span>
              </span>
              {time && (
                <span className="late shrink-0 text-right leading-tight">
                  <span className={isChosen ? "" : "text-muted"}>
                    {dayName(time, today, true)}
                  </span>
                  <strong
                    className={`block text-xl ${isChosen ? "" : "text-accent"}`}
                  >
                    {formatClock(time)}
                  </strong>
                </span>
              )}
            </button>
          );
          return (
            <li key={person.id}>
              {times ? (
                <Suspense fallback={row()}>
                  <WithTime times={times} staffId={person.id}>
                    {row}
                  </WithTime>
                </Suspense>
              ) : (
                row()
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function WithTime({
  times,
  staffId,
  children,
}: {
  times: Times;
  staffId: string;
  children: (time?: string) => ReactNode;
}) {
  return children(use(times)[staffId]);
}

function servicesOf(
  person: SalonPageData["staff"][number],
  services: SalonPageData["services"],
) {
  const own = services.filter((s) => person.serviceIds.includes(s.id));
  return own.length === services.length && own.length > 1
    ? "Bütün hizmetler"
    : own.map((s) => s.name).join(", ");
}

export function OpeningHours({
  hours,
  className,
}: {
  hours: SalonPageData["hours"];
  className?: string;
}) {
  if (hours.length === 0) return null;
  return (
    <section className={className}>
      <h2 className="font-display text-2xl">Çalışma saatleri</h2>
      <dl className="mt-3">
        {groupDays(hours).map(({ label, text }) => (
          <div key={label} className="flex justify-between gap-4 py-2 text-lg">
            <dt>{label}</dt>
            <dd
              className={`whitespace-nowrap ${text ? "font-semibold" : "text-muted"}`}
            >
              {text ?? "Kapalı"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Joins neighbouring days with the same hours into one line. */
function groupDays(hours: SalonPageData["hours"]) {
  const groups: { first: number; last: number; text?: string }[] = [];
  for (let day = 1; day <= 7; day++) {
    const row = hours.find((h) => h.weekday === day);
    const text = row && `${row.from} - ${row.to}`;
    const previous = groups.at(-1);
    if (previous && previous.text === text) previous.last = day;
    else groups.push({ first: day, last: day, text });
  }
  return groups.map(({ first, last, text }) => ({
    label:
      first === last
        ? weekdayNames[first - 1]
        : `${weekdayNames[first - 1]} - ${weekdayNames[last - 1]}`,
    text,
  }));
}
