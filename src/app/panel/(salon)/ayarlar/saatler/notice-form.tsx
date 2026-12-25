"use client";

import { useState } from "react";
import { primaryButton } from "@/components/form";
import { SaveStatus, useSave } from "@/components/use-save";
import { submitMinNotice } from "../team-actions";
import { noticeText } from "./notice-text";

/** The least time customers must leave before an appointment. */
export function NoticeForm({
  minutes,
  choices,
}: {
  minutes: number;
  choices: number[];
}) {
  const [chosen, setChosen] = useState(minutes);
  const save = useSave();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitMinNotice(chosen));
      }}
    >
      <fieldset className="mb-5">
        <legend className="mb-4 text-muted">
          Müşteri randevuyu en geç ne kadar önce alabilsin? Siz takvimden her
          zaman ekleyebilirsiniz.
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {choices.map((choice) => (
            <label
              key={choice}
              className="flex min-h-14 cursor-pointer items-center justify-center rounded-xl bg-accent-soft px-1 text-center font-semibold text-accent transition-colors has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="notice"
                value={choice}
                checked={chosen === choice}
                onChange={() => {
                  setChosen(choice);
                  save.clear();
                }}
                className="sr-only"
              />
              {noticeText(choice)}
            </label>
          ))}
        </div>
      </fieldset>
      <SaveStatus save={save} />
      <button type="submit" disabled={save.pending} className={primaryButton}>
        {save.pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
