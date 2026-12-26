"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { istanbulDate } from "@/lib/istanbul-time";
import type { EntryChange } from "@/lib/owner-schedule";
import type { ListName } from "./lists";
import { submitEntryChange } from "./owner-actions";
import { ownerErrorText } from "./owner-errors";

const pill =
  "inline-flex min-h-12 items-center rounded-full px-5 font-semibold disabled:opacity-60";
const actionButton = `${pill} bg-surface text-accent ring-1 ring-line hover:ring-accent`;
/** The way to a cancellation, and the button that carries it out. */
const cancelButton = `${pill} bg-surface text-danger ring-1 ring-line hover:ring-danger`;
const sureButton = `${pill} bg-danger text-white`;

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

  const button = (
    label: string,
    onClick: () => void,
    className = actionButton,
  ) => (
    <button
      type="button"
      disabled={pending}
      onClick={onClick}
      className={className}
    >
      {label}
    </button>
  );

  return (
    <div className="mt-3 text-foreground">
      {confirming ? (
        <>
          <p className="arrive mb-3">
            {isBlock
              ? "Bu saatler yeniden randevuya açılsın mı?"
              : "Randevu iptal edilsin mi? Saat yeniden boşa çıkar."}
          </p>
          <div className="flex flex-wrap gap-2">
            {button(
              isBlock ? "Evet, aç" : "Evet, iptal et",
              () => apply("cancel"),
              isBlock ? undefined : sureButton,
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
                  className={actionButton}
                >
                  Taşı
                </Link>
              )}
              {button(
                isBlock ? "Saati aç" : "İptal et",
                () => setConfirming(true),
                isBlock ? undefined : cancelButton,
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
