"use client";

import { secondaryButton } from "@/components/form";
import { SaveStatus, useSave } from "@/components/use-save";
import { submitClearProblems } from "../actions";

export function ClearProblems({
  /** The newest one on the screen; what comes after it stays. */
  until,
}: {
  until: string;
}) {
  const save = useSave();
  return (
    <div className="mt-6 lg:max-w-md">
      <SaveStatus save={save} savedText="Temizlendi." />
      <button
        type="button"
        disabled={save.pending}
        onClick={() => save.run(() => submitClearProblems(until))}
        className={secondaryButton}
      >
        {save.pending ? "Temizleniyor…" : "Listeyi temizle"}
      </button>
    </div>
  );
}
