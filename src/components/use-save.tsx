"use client";

import Link from "next/link";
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
  invalid_end_date:
    "Bugün ya da sonrası için, en çok 5 yıl ileriye bir gün seçin. Süresiz olsun isterseniz boş bırakın.",
  invalid_sms_limit: "0 ile 100.000 arasında bir sayı yazın.",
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

/** The appointments a change did not touch, and the way to them. */
export function StillBooked({ count = 0 }: { count?: number }) {
  if (count === 0) return null;
  return (
    <div className="arrive mb-4 rounded-xl bg-surface px-4 py-3 ring-1 ring-danger">
      <p className="font-semibold text-danger">
        Bu günlere alınmış {count} randevu duruyor.
      </p>
      <Link
        href="/panel/izinli-randevular"
        transitionTypes={["forward"]}
        className="inline-flex min-h-12 items-center font-semibold text-accent underline underline-offset-4"
      >
        Randevulara bak
      </Link>
    </div>
  );
}
