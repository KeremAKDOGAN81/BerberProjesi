"use client";

import { useState, useTransition } from "react";
import { ErrorNote } from "@/components/form";
import type { SettingsError, SettingsResult } from "@/lib/settings-result";

export type SaveError = SettingsError | "failed";
type Saved = Extract<SettingsResult, { ok: true }>;

export const settingsErrorText: Record<SaveError, string> = {
  not_allowed: "Bu işlem için yetkiniz yok.",
  invalid_request: "Seçiminiz alınamadı. Sayfayı yenileyip yeniden deneyin.",
  invalid_name: "Kişinin adını yazın.",
  invalid_salon_name: "Salonun adını yazın.",
  invalid_salon_phone:
    "Numarayı alan koduyla yazın, örneğin 0380 523 12 34. İsterseniz boş bırakın.",
  invalid_address: "Adresi biraz daha açık yazın, en çok 200 harf olabilir.",
  invalid_instagram:
    "Hesap adını @hesabiniz gibi yazın ya da Instagram bağlantısını yapıştırın.",
  invalid_slug:
    "En az 3 karakter yazın. Yalnızca küçük İngilizce harf, rakam ve araya tek tire kullanılabilir.",
  slug_taken: "Bu adres kullanılamıyor. Başka bir adres yazın.",
  invalid_phone: "Numarayı 05XX XXX XX XX biçiminde yazın.",
  phone_in_use:
    "Bu numara başka birinin girişinde kullanılıyor. Başka bir numara yazın.",
  invalid_time: "Saatleri kontrol edin. Bitiş, başlangıçtan sonra olmalı.",
  invalid_days: "En az bir gün seçin.",
  invalid_date:
    "Günleri kontrol edin. İlk gün bugün ya da sonrası, son gün en çok bir yıl sonrası olabilir.",
  changed: "Bu kayıt bulunamadı. Sayfayı yenileyip yeniden deneyin.",
  failed: "Kaydedilemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};

/** Runs one save at a time and remembers how the last one went. */
export function useSave() {
  const [error, setError] = useState<SaveError>();
  const [saved, setSaved] = useState<Saved>();
  const [pending, startTransition] = useTransition();

  function clear() {
    setError(undefined);
    setSaved(undefined);
  }
  function run(
    change: () => Promise<SettingsResult>,
    onSaved?: (result: Saved) => void,
  ) {
    if (pending) return;
    startTransition(async () => {
      clear();
      try {
        const result = await change();
        if (result.ok) {
          setSaved(result);
          onSaved?.(result);
        } else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }
  return { error, saved, pending, run, clear };
}

export function SaveStatus({
  save,
  savedText = "Kaydedildi.",
}: {
  save: Pick<ReturnType<typeof useSave>, "error" | "saved">;
  savedText?: string;
}) {
  if (save.error) return <ErrorNote>{settingsErrorText[save.error]}</ErrorNote>;
  return (
    <p role="status" className="mb-4 font-semibold text-accent empty:hidden">
      {save.saved ? savedText : null}
    </p>
  );
}

/** What to tell the owner about appointments a change did not touch. */
export const stillBooked = (count: number) =>
  `Takvimde ${count} randevu duruyor. Müşterileri arayıp bu randevuları takvimden iptal edin ya da yerinde bırakın.`;
