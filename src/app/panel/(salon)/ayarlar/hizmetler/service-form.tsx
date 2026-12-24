"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BackLink } from "@/components/back-link";
import {
  ErrorNote,
  Field,
  primaryButton,
  secondaryButton,
} from "@/components/form";
import type {
  ServiceError,
  ServiceResult,
  ServiceSetting,
} from "@/lib/service-settings";
import { submitService, submitServiceActive } from "./actions";

const LIST = "/panel/ayarlar/hizmetler";
const errorText: Record<ServiceError | "failed", string> = {
  not_allowed: "Bu işlemi yalnızca salon sahibi yapabilir.",
  invalid_name: "Hizmetin adını yazın.",
  duplicate_name: "Bu adda bir hizmet zaten var. Başka bir ad yazın.",
  invalid_duration: "5 ile 720 arasında, 5'in katı bir sayı yazın.",
  invalid_price: "Fiyatı 450 ya da 450,50 gibi yazın.",
  changed: "Bu hizmet bulunamadı. Listeye dönüp yeniden deneyin.",
  failed: "Kaydedilemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};

/** Adds a service, or edits the given one. */
export function ServiceForm({ service }: { service?: ServiceSetting }) {
  const router = useRouter();
  const [name, setName] = useState(service?.name ?? "");
  const [duration, setDuration] = useState(
    service ? String(service.durationMinutes) : "30",
  );
  const [price, setPrice] = useState(
    service ? String(service.price).replace(".", ",") : "",
  );
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<ServiceError | "failed">();
  const [pending, startTransition] = useTransition();

  function run(change: () => Promise<ServiceResult>) {
    if (pending) return;
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await change();
        if (result.ok) router.push(LIST, { transitionTypes: ["back"] });
        else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  const at = (...errors: ServiceError[]) =>
    errors.some((e) => e === error) ? errorText[error!] : undefined;
  const isInline = !!at(
    "invalid_name",
    "duplicate_name",
    "invalid_duration",
    "invalid_price",
  );

  return (
    <div className="desk">
      <form
        noValidate
        className="mt-8 lg:mt-0"
        onSubmit={(event) => {
          event.preventDefault();
          run(() =>
            submitService(service?.id ?? null, { name, duration, price }),
          );
        }}
      >
        <Field
          label="Hizmetin adı"
          placeholder="Saç kesimi"
          autoComplete="off"
          value={name}
          onChange={setName}
          error={at("invalid_name", "duplicate_name")}
        />
        <div className="lg:grid lg:grid-cols-2 lg:gap-5">
          <Field
            label="Süre (dakika)"
            inputMode="numeric"
            autoComplete="off"
            value={duration}
            onChange={setDuration}
            error={at("invalid_duration")}
          />
          <Field
            label="Fiyat (TL)"
            inputMode="decimal"
            autoComplete="off"
            value={price}
            onChange={setPrice}
            error={at("invalid_price")}
          />
        </div>
        <p className="mb-5 text-muted">
          {service
            ? "Yeni fiyat ve süre bundan sonraki randevularda geçerli olur. Alınmış randevular değişmez."
            : "Hizmet, randevu alınan bütün çalışanlara eklenir."}
        </p>
        {error && !isInline && <ErrorNote>{errorText[error]}</ErrorNote>}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Kaydediliyor…" : service ? "Kaydet" : "Hizmet ekle"}
        </button>
      </form>

      {service && !confirming && (
        <button
          type="button"
          disabled={pending}
          className={`mt-3 ${secondaryButton}`}
          onClick={() =>
            service.isActive
              ? setConfirming(true)
              : run(() => submitServiceActive(service.id, true))
          }
        >
          {service.isActive ? "Hizmeti kaldır" : "Hizmeti yeniden aç"}
        </button>
      )}
      {service && confirming && (
        <div className="mt-6 rounded-xl bg-surface p-4 ring-1 ring-line">
          <p className="mb-4 text-lg">
            Müşteriler artık bu hizmeti seçemez. Alınmış randevular takvimde
            kalır.
          </p>
          <div className="grid gap-3">
            <button
              type="button"
              disabled={pending}
              className={primaryButton}
              onClick={() => run(() => submitServiceActive(service.id, false))}
            >
              Evet, kaldır
            </button>
            <button
              type="button"
              disabled={pending}
              className={secondaryButton}
              onClick={() => setConfirming(false)}
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}
      <BackLink href={LIST}>Hizmetlere dön</BackLink>
    </div>
  );
}
