"use client";

import { useState } from "react";
import { Field, primaryButton } from "@/components/form";
import { SaveStatus, settingsErrorText, useSave } from "@/components/use-save";
import { submitSmsLimit } from "../actions";

/** The most SMS the whole site may send in one day. */
export function LimitForm({ limit }: { limit: number }) {
  const [typed, setTyped] = useState(String(limit));
  const save = useSave();
  const isWrong = save.error === "invalid_sms_limit";
  return (
    <form
      noValidate
      className="mt-5"
      onSubmit={(event) => {
        event.preventDefault();
        // An empty field is a slip and not a wish for none at all.
        save.run(() => submitSmsLimit(typed.trim() ? Number(typed) : NaN));
      }}
    >
      <Field
        label="Bir günde en çok"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={typed}
        onChange={(value) => {
          setTyped(value);
          save.clear();
        }}
        error={isWrong ? settingsErrorText.invalid_sms_limit : undefined}
      />
      {!isWrong && <SaveStatus save={save} />}
      {typed.trim() !== String(limit) && (
        <button type="submit" disabled={save.pending} className={primaryButton}>
          {save.pending ? "Kaydediliyor…" : "Sınırı kaydet"}
        </button>
      )}
    </form>
  );
}
