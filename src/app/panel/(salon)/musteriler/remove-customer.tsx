"use client";

import { useState, useTransition } from "react";
import { ErrorNote } from "@/components/form";
import type { RemoveCustomerResult } from "@/lib/customers";
import { submitRemoveCustomer } from "./actions";

type RemoveError =
  Extract<RemoveCustomerResult, { ok: false }>["error"] | "failed";

const errorText: Record<RemoveError, string> = {
  not_allowed: "Bu işlemi yalnızca salon sahibi yapabilir.",
  has_upcoming:
    "Bu müşterinin gelecek randevusu var. Önce onu iptal edin ya da bitmesini bekleyin.",
  changed: "Bu müşterinin kaydı az önce değişti. Yeniden arayın.",
  failed: "Silinemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};

/** For a customer who wants their details deleted. */
export function RemoveCustomer({
  appointmentId,
  hasUpcoming,
  hasPhone,
  onRemoved,
}: {
  /** Any appointment of theirs. */
  appointmentId: string;
  hasUpcoming: boolean;
  hasPhone: boolean;
  onRemoved: () => void;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<RemoveError>();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await submitRemoveCustomer(appointmentId);
        if (result.ok) onRemoved();
        else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  if (!isAsking) {
    return (
      <button
        type="button"
        onClick={() => setIsAsking(true)}
        className="min-h-12 font-semibold text-muted underline-offset-4 hover:underline lg:ml-auto"
      >
        Bilgilerini sil
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label="Müşterinin bilgilerini sil"
      className="arrive mt-2 w-full border-t border-line pt-4"
    >
      <p className="mb-3">
        {hasUpcoming
          ? errorText.has_upcoming
          : `${hasPhone ? "Adı ve numarası" : "Adı"} bütün randevu kayıtlarından silinir. Bu geri alınamaz. Randevu geliriniz değişmez.`}
      </p>
      {error && !(hasUpcoming && error === "has_upcoming") && (
        <ErrorNote>{errorText[error]}</ErrorNote>
      )}
      <div className="flex flex-wrap gap-2">
        {!hasUpcoming && (
          <button
            type="button"
            disabled={pending}
            onClick={remove}
            className="min-h-12 rounded-full bg-danger px-5 font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Siliniyor…" : "Evet, sil"}
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setIsAsking(false);
            setError(undefined);
          }}
          className="min-h-12 rounded-full px-5 font-semibold text-accent ring-1 ring-line hover:ring-accent disabled:opacity-60"
        >
          Vazgeç
        </button>
      </div>
    </div>
  );
}
