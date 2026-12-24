"use client";

import { useState } from "react";
import { Field, secondaryButton } from "@/components/form";
import { formatDay } from "@/lib/format";
import type { TimeOffSetting } from "@/lib/hours-settings";
import { EntryList } from "./entry-list";
import { submitTimeOff } from "./team-actions";
import { SaveStatus, stillBooked, useSave } from "@/components/use-save";

export function TimeOffEditor({
  staffId,
  timeOff,
  today,
}: {
  staffId: string | null;
  timeOff: TimeOffSetting[];
  today: string;
}) {
  const [firstDay, setFirstDay] = useState("");
  const [lastDay, setLastDay] = useState("");
  const save = useSave();
  const affected = save.saved?.affected ?? 0;
  const noun = staffId ? "İzin" : "Tatil";

  return (
    <>
      <EntryList
        table="time_off"
        entries={timeOff.map((entry) => ({
          ids: [entry.id],
          title:
            entry.firstDay === entry.lastDay
              ? formatDay(entry.firstDay)
              : `${formatDay(entry.firstDay)} - ${formatDay(entry.lastDay)}`,
        }))}
      />
      <form
        noValidate
        onChange={save.clear}
        onSubmit={(event) => {
          event.preventDefault();
          save.run(
            // One day is enough for a single day off.
            () =>
              submitTimeOff(staffId, {
                firstDay,
                lastDay: lastDay || firstDay,
              }),
            () => {
              setFirstDay("");
              setLastDay("");
            },
          );
        }}
      >
        <Field
          label="İlk gün"
          type="date"
          min={today}
          value={firstDay}
          onChange={setFirstDay}
        />
        <Field
          label="Son gün (tek günse boş bırakın)"
          type="date"
          min={firstDay || today}
          value={lastDay}
          onChange={setLastDay}
        />
        <SaveStatus
          save={save}
          savedText={`${noun} eklendi.${affected ? ` ${stillBooked(affected)}` : ""}`}
        />
        <button
          type="submit"
          disabled={save.pending}
          className={secondaryButton}
        >
          {save.pending ? "Ekleniyor…" : `${noun} ekle`}
        </button>
      </form>
    </>
  );
}
