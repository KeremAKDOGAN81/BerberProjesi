"use client";

import { useState } from "react";
import { primaryButton } from "@/components/form";
import { weekdayNames } from "@/lib/format";
import type { DayHours } from "@/lib/hours-settings";
import { submitWeek } from "./team-actions";
import { SaveStatus, useSave } from "./use-save";

const box =
  "min-h-12 w-full rounded-xl bg-surface px-3 text-lg ring-1 ring-line";

export function WeekHoursForm({
  staffId,
  week,
}: {
  staffId: string | null;
  week: DayHours[];
}) {
  // Times stay filled in while a day is closed, so reopening it is one tap.
  const [days, setDays] = useState(() =>
    week.map((day) => ({ from: "09:00", to: "19:00", ...day })),
  );
  const save = useSave();
  const change = (index: number, values: Partial<(typeof days)[number]>) =>
    setDays(
      days.map((day, i) =>
        i === index ? ({ ...day, ...values } as typeof day) : day,
      ),
    );

  return (
    <form
      noValidate
      onChange={save.clear}
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() =>
          submitWeek(
            staffId,
            days.map(
              ({ mode, from, to }): DayHours =>
                mode === "open" ? { mode, from, to } : { mode },
            ),
          ),
        );
      }}
    >
      <ul className="mb-5 space-y-4">
        {days.map((day, index) => {
          const name = weekdayNames[index];
          return (
            <li key={name}>
              <div className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
                <span className="font-semibold">{name}</span>
                <select
                  aria-label={name}
                  value={day.mode}
                  onChange={(event) =>
                    change(index, {
                      mode: event.target.value as DayHours["mode"],
                    })
                  }
                  className={box}
                >
                  {staffId && <option value="default">Salonun saatleri</option>}
                  <option value="open">{staffId ? "Özel saat" : "Açık"}</option>
                  <option value="off">{staffId ? "Çalışmıyor" : "Kapalı"}</option>
                </select>
              </div>
              {day.mode === "open" && (
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <input
                    type="time"
                    aria-label={`${name} başlangıç`}
                    value={day.from}
                    onChange={(e) => change(index, { from: e.target.value })}
                    className={box}
                  />
                  <input
                    type="time"
                    aria-label={`${name} bitiş`}
                    value={day.to}
                    onChange={(e) => change(index, { to: e.target.value })}
                    className={box}
                  />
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
      <button type="submit" disabled={save.pending} className={primaryButton}>
        {save.pending ? "Kaydediliyor…" : "Saatleri kaydet"}
      </button>
    </form>
  );
}
