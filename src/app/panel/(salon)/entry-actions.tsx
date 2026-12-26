"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { istanbulDate } from "@/lib/istanbul-time";
import type { EntryChange } from "@/lib/owner-schedule";
import type { ListName } from "./lists";
import { submitEntryChange } from "./owner-actions";
import { ownerErrorText } from "./owner-errors";

const actionButton =
  "min-h-12 rounded-xl px-4 font-semibold ring-1 ring-edge hover:ring-accent disabled:opacity-60";

/** The owner's buttons under one calendar entry. */
export function EntryActions({
  entry: { id, kind, status, startsAt },
  now,
  from,
  onChanged,
}: {
  entry: {
    id: string;
    kind: "appointment" | "block";
    status: string;
    startsAt: string;
  };
  now: Date;
  /** After a move the owner goes on with the list this stands in. */
  from?: ListName;
  /** For lists that do not renew themselves. */
  onChanged?: () => void;
}) {
  const isBlock = kind === "block";
  const isNoShow = status === "no_show";
  const hasStarted = new Date(startsAt) <= now;
  // Someone who missed the morning may still come in the afternoon.
  const canMove =
    !isBlock && istanbulDate(new Date(startsAt)) >= istanbulDate(now);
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
        // Also after "changed", to show what it looks like now.
        onChanged?.();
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
              {canMove && (
                <Link
                  href={`/panel/randevu-tasi/${id}${from ? `?don=${from}` : ""}`}
                  transitionTypes={["forward"]}
                  className={`inline-flex items-center ${actionButton}`}
                >
                  Taşı
                </Link>
              )}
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
