"use client";

import { useState } from "react";
import { Field, secondaryButton } from "@/components/form";
import { shortWeekdayNames, weekdayNames } from "@/lib/format";
import type { BreakSetting } from "@/lib/hours-settings";
import { EntryList } from "./entry-list";
import { submitBreak } from "./team-actions";
import { SaveStatus, useSave } from "@/components/use-save";

export function BreaksEditor({
  staffId,
  breaks,
}: {
  staffId: string | null;
  breaks: BreakSetting[];
}) {
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [from, setFrom] = useState("13:00");
  const [to, setTo] = useState("14:00");
  const save = useSave();

  return (
    <>
      <EntryList
        table="breaks"
        entries={breaks.map((entry) => ({
          ids: entry.ids,
          title: `${entry.from} - ${entry.to}`,
          detail:
            entry.weekdays.length === 7
              ? "Her gün"
              : entry.weekdays
                  .map((day) => shortWeekdayNames[day - 1])
                  .join(", "),
        }))}
      />
      <form
        noValidate
        onChange={save.clear}
        onSubmit={(event) => {
          event.preventDefault();
          save.run(
            () => submitBreak(staffId, { weekdays, from, to }),
            () => setWeekdays([]),
          );
        }}
      >
        <fieldset className="mb-5">
          <legend className="mb-2 font-semibold">Mola günleri</legend>
          <div className="grid grid-cols-4 gap-2">
            {weekdayNames.map((name, index) => (
              <label
                key={name}
                className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl font-semibold ring-1 ring-edge has-checked:bg-accent has-checked:text-white has-checked:ring-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
              >
                <input
                  type="checkbox"
                  aria-label={name}
                  checked={weekdays.includes(index + 1)}
                  onChange={(event) =>
                    setWeekdays(
                      event.target.checked
                        ? [...weekdays, index + 1]
                        : weekdays.filter((day) => day !== index + 1),
                    )
                  }
                  className="sr-only"
                />
                {shortWeekdayNames[index]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Mola başlangıcı"
            type="time"
            value={from}
            onChange={setFrom}
          />
          <Field label="Mola bitişi" type="time" value={to} onChange={setTo} />
        </div>
        <SaveStatus save={save} savedText="Mola eklendi." />
        <button
          type="submit"
          disabled={save.pending}
          className={secondaryButton}
        >
          {save.pending ? "Ekleniyor…" : "Mola ekle"}
        </button>
      </form>
    </>
  );
}
