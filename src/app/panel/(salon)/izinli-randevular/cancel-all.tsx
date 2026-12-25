"use client";

import { useState, useTransition } from "react";
import { ErrorNote, primaryButton, secondaryButton } from "@/components/form";
import { submitCancelAll } from "../owner-actions";
import { ownerErrorText } from "../owner-errors";

export function CancelAll({
  ids,
  withPhone,
}: {
  ids: string[];
  /** How many of the customers get a message. */
  withPhone: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<keyof typeof ownerErrorText>();
  const [pending, startTransition] = useTransition();

  function cancelAll() {
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await submitCancelAll(ids);
        if (!result.ok) setError(result.error);
      } catch {
        setError("failed");
      }
      setConfirming(false);
    });
  }

  if (ids.length < 2) return null;
  return (
    <div className="mt-8 max-w-2xl">
      {error && <ErrorNote>{ownerErrorText[error]}</ErrorNote>}
      {confirming ? (
        <div className="arrive rounded-3xl bg-surface p-5 ring-1 ring-line">
          <p className="mb-4 text-lg">
            Listedeki {ids.length} randevu iptal edilsin mi?{" "}
            {withPhone === ids.length
              ? "Müşterilere SMS ile haber verilir."
              : withPhone === 0
                ? "Müşterilerin numarası yazılı olmadığı için SMS gitmez."
                : `Numarası yazılı olan ${withPhone} müşteriye SMS ile haber verilir.`}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={pending}
              onClick={cancelAll}
              className={primaryButton}
            >
              {pending ? "İptal ediliyor…" : "Evet, iptal et"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
              className={secondaryButton}
            >
              Vazgeç
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={secondaryButton}
        >
          Hepsini iptal et
        </button>
      )}
    </div>
  );
}
