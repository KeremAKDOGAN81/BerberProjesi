"use client";

import { useState, useTransition } from "react";
import type { EntryChange } from "@/lib/owner-schedule";
import { submitEntryChange } from "./owner-actions";
import { ownerErrorText } from "./owner-errors";

const actionButton =
  "min-h-12 rounded-xl px-4 font-semibold ring-1 ring-line hover:ring-accent disabled:opacity-60";

/** The owner's buttons under one calendar entry. */
export function EntryActions({
  id,
  isBlock,
  isNoShow,
  hasStarted,
}: {
  id: string;
  isBlock: boolean;
  isNoShow: boolean;
  hasStarted: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<keyof typeof ownerErrorText>();
  const [pending, startTransition] = useTransition();

  function apply(change: EntryChange) {
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await submitEntryChange(id, change);
        if (!result.ok) setError(result.error);
        setConfirming(false);
      } catch {
        setError("failed");
      }
    });
  }

  const button = (label: string, onClick: () => void) => (
    <button
      type="button"
      disabled={pending}
      onClick={onClick}
      className={actionButton}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-2 text-foreground">
      {confirming ? (
        <>
          <p className="mb-2">
            {isBlock
              ? "Bu saatler yeniden randevuya açılsın mı?"
              : "Randevu iptal edilsin mi? Saat yeniden boşa çıkar."}
          </p>
          <div className="flex flex-wrap gap-2">
            {button(isBlock ? "Evet, aç" : "Evet, iptal et", () =>
              apply("cancel"),
            )}
            {button("Vazgeç", () => setConfirming(false))}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {isNoShow ? (
            button("Müşteri geldi", () => apply("undo_no_show"))
          ) : (
            <>
              {!isBlock &&
                hasStarted &&
                button("Gelmedi", () => apply("no_show"))}
              {button(isBlock ? "Saati aç" : "İptal et", () =>
                setConfirming(true),
              )}
            </>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-danger">
          {ownerErrorText[error]}
        </p>
      )}
    </div>
  );
}
