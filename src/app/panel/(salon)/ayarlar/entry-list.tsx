"use client";

import { submitRemoval } from "./team-actions";
import { SaveStatus, useSave } from "@/components/use-save";

/** Saved breaks or days off, each with a button that removes it. */
export function EntryList({
  table,
  entries,
}: {
  table: "breaks" | "time_off";
  entries: { ids: string[]; title: string; detail?: string }[];
}) {
  const save = useSave();
  return (
    <>
      <ul className="mb-5 divide-y divide-line empty:hidden">
        {entries.map(({ ids, title, detail }) => (
          <li
            key={ids.join()}
            className="flex items-center justify-between gap-4 py-2"
          >
            <span className="min-w-0">
              <span className="block font-semibold">{title}</span>
              {detail && <span className="text-muted">{detail}</span>}
            </span>
            <button
              type="button"
              disabled={save.pending}
              aria-label={`${title} kaydını kaldır`}
              onClick={() => save.run(() => submitRemoval(table, ids))}
              className="min-h-12 px-3 font-semibold text-danger underline-offset-4 hover:underline disabled:opacity-60"
            >
              Kaldır
            </button>
          </li>
        ))}
      </ul>
      <SaveStatus save={save} savedText="Kaldırıldı." />
    </>
  );
}
