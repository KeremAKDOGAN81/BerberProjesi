"use client";

import { useId, useState } from "react";
import { primaryButton } from "@/components/form";
import { weekdayNames } from "@/lib/format";
import type { DayHours } from "@/lib/hours-settings";
import { submitWeek } from "./team-actions";
import { SaveStatus, useSave } from "@/components/use-save";

/** Times stay filled in while a day is closed, so reopening it is one tap. */
type Day = { mode: DayHours["mode"]; from: string; to: string };

// Closing at midnight is written as 00:00.
const isBackwards = (day: Day) =>
  day.mode === "open" && day.to !== "00:00" && day.from >= day.to;

const toWeek = (days: Day[]) =>
  days.map(({ mode, from, to }): DayHours =>
    mode === "open" ? { mode, from, to } : { mode },
  );

/** The week as on a shop door. Tapping a day opens its settings below it. */
export function WeekHoursForm({
  staffId,
  week,
}: {
  staffId: string | null;
  week: DayHours[];
}) {
  const [days, setDays] = useState<Day[]>(() =>
    week.map((day) => ({ from: "09:00", to: "19:00", ...day })),
  );
  const [saved, setSaved] = useState(() => JSON.stringify(week));
  const [openDay, setOpenDay] = useState<number>();
  const id = useId();
  const save = useSave();
  const isChanged = JSON.stringify(toWeek(days)) !== saved;

  const modes: { mode: Day["mode"]; label: string }[] = staffId
    ? [
        { mode: "default", label: "Salonla aynı" },
        { mode: "open", label: "Özel saat" },
        { mode: "off", label: "Çalışmıyor" },
      ]
    : [
        { mode: "open", label: "Açık" },
        { mode: "off", label: "Kapalı" },
      ];
  const [startLabel, endLabel] = staffId
    ? ["Başlangıç", "Bitiş"]
    : ["Açılış", "Kapanış"];

  function change(update: (day: Day, index: number) => Day) {
    save.clear();
    setDays(days.map(update));
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const wanted = toWeek(days);
        save.run(
          () => submitWeek(staffId, wanted),
          () => {
            setSaved(JSON.stringify(wanted));
            setOpenDay(undefined);
          },
        );
      }}
    >
      <ul className="mb-5 divide-y divide-line">
        {days.map((day, index) => {
          const name = weekdayNames[index];
          const isOpen = index === openDay;
          const edit = (values: Partial<Day>) =>
            change((other, i) =>
              i === index ? { ...other, ...values } : other,
            );
          const differs = days.some(
            (other) =>
              other.mode === "open" &&
              (other.from !== day.from || other.to !== day.to),
          );
          return (
            <li key={name}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? `${id}-${index}` : undefined}
                onClick={() => setOpenDay(isOpen ? undefined : index)}
                className="flex min-h-14 w-full items-center gap-3 text-left text-lg hover:text-accent"
              >
                <span className="flex-1">{name}</span>
                <span
                  className={
                    isBackwards(day)
                      ? "font-semibold text-danger"
                      : day.mode === "open"
                        ? "font-semibold"
                        : "text-muted"
                  }
                >
                  {day.mode === "open"
                    ? `${day.from} - ${day.to}`
                    : modes.find(({ mode }) => mode === day.mode)?.label}
                </span>
                <svg
                  aria-hidden
                  viewBox="0 0 16 10"
                  className={`h-2.5 w-4 shrink-0 fill-none stroke-accent stroke-2 transition-transform ${isOpen ? "rotate-180" : ""}`}
                >
                  <path d="m2 2 6 6 6-6" />
                </svg>
              </button>
              {isOpen && (
                <div id={`${id}-${index}`} className="arrive pt-1 pb-5">
                  <fieldset>
                    <legend className="sr-only">{name}</legend>
                    <div className="flex gap-1 rounded-2xl bg-accent-soft p-1">
                      {modes.map(({ mode, label }) => (
                        <label
                          key={mode}
                          className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl px-1 text-center leading-tight font-semibold text-muted has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                        >
                          <input
                            type="radio"
                            name={`${id}-${index}-mode`}
                            checked={day.mode === mode}
                            onChange={() => edit({ mode })}
                            className="sr-only"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {day.mode === "open" && (
                    <>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <TimeField
                          label={startLabel}
                          value={day.from}
                          onChange={(from) => edit({ from })}
                        />
                        <TimeField
                          label={endLabel}
                          value={day.to}
                          onChange={(to) => edit({ to })}
                        />
                      </div>
                      {isBackwards(day) ? (
                        <p role="alert" className="mt-3 text-danger">
                          {endLabel} saati, {startLabel.toLocaleLowerCase("tr")}{" "}
                          saatinden sonra olmalı.
                        </p>
                      ) : (
                        differs && (
                          <button
                            type="button"
                            onClick={() =>
                              change((other) =>
                                other.mode === "open"
                                  ? { ...other, from: day.from, to: day.to }
                                  : other,
                              )
                            }
                            className="mt-3 min-h-12 w-full rounded-full px-4 py-2 leading-tight font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft"
                          >
                            {staffId
                              ? "Özel saatli bütün günlere uygula"
                              : "Açık bütün günlere uygula"}
                          </button>
                        )
                      )}
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mb-5 text-muted">
        Gece yarısı kapanış için 00:00 yazın. Alınmış randevular değişmez.
      </p>
      <SaveStatus save={save} />
      {isChanged && !save.pending && !save.error && (
        <p role="status" className="mb-4 font-semibold">
          Değişiklikler henüz kaydedilmedi.
        </p>
      )}
      <button type="submit" disabled={save.pending} className={primaryButton}>
        {save.pending ? "Kaydediliyor…" : "Saatleri kaydet"}
      </button>
    </form>
  );
}

function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="font-semibold">
      {label}
      <input
        type="time"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-13 w-full rounded-xl bg-surface px-3 text-lg font-normal ring-1 ring-edge"
      />
    </label>
  );
}
