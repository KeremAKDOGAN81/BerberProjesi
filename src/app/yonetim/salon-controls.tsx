"use client";

import { useState } from "react";
import {
  SaveStatus,
  settingsErrorText,
  useSave,
} from "@/app/panel/ayarlar/use-save";
import { Field, primaryButton, secondaryButton } from "@/components/form";
import { formatPhone } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { submitOwnerPhone, submitSubscription } from "./actions";

export function OwnerPhoneForm({
  salonId,
  phone,
}: {
  salonId: string;
  phone: string | null;
}) {
  const [typed, setTyped] = useState(phone ? formatPhone(phone) : "");
  const save = useSave();
  const phoneError =
    save.error === "invalid_phone" || save.error === "phone_in_use"
      ? save.error
      : undefined;
  return (
    <form
      noValidate
      className="mt-3"
      onChange={save.clear}
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitOwnerPhone(salonId, typed));
      }}
    >
      <Field
        label="Sahibin giriş numarası"
        type="tel"
        autoComplete="off"
        placeholder="05XX XXX XX XX"
        value={typed}
        onChange={setTyped}
        error={phoneError && settingsErrorText[phoneError]}
      />
      {!phoneError && <SaveStatus save={save} />}
      {normalizePhone(typed) !== phone && (
        <>
          <p className="mb-4 text-muted">
            Kaydedince eski numara bu salonun paneline giremez.
          </p>
          <button
            type="submit"
            disabled={save.pending}
            className={`mb-5 ${primaryButton}`}
          >
            {save.pending ? "Kaydediliyor…" : "Numarayı kaydet"}
          </button>
        </>
      )}
    </form>
  );
}

export function SubscriptionControls({
  salonId,
  isActive,
}: {
  salonId: string;
  isActive: boolean;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const save = useSave();
  const change = (next: boolean) =>
    save.run(
      () => submitSubscription(salonId, next),
      () => setIsAsking(false),
    );
  if (!isActive) {
    return (
      <>
        <p className="mb-4 text-muted">
          Yeni randevu alınmıyor. Eski kayıtlar duruyor.
        </p>
        {save.error && <SaveStatus save={save} />}
        <button
          type="button"
          disabled={save.pending}
          onClick={() => change(true)}
          className={primaryButton}
        >
          {save.pending ? "Açılıyor…" : "Aboneliği aç"}
        </button>
      </>
    );
  }
  if (!isAsking) {
    return (
      <button
        type="button"
        onClick={() => setIsAsking(true)}
        className={secondaryButton}
      >
        Aboneliği kapat
      </button>
    );
  }
  return (
    <div role="group" aria-label="Aboneliği kapat">
      <p className="mb-4">
        Salon yeni randevu alamaz. Alınmış randevular ve eski kayıtlar silinmez;
        aboneliği istediğiniz zaman yeniden açabilirsiniz.
      </p>
      {save.error && <SaveStatus save={save} />}
      <div className="grid gap-3">
        <button
          type="button"
          disabled={save.pending}
          onClick={() => change(false)}
          className="min-h-14 w-full rounded-full bg-danger px-6 text-lg font-semibold text-white disabled:opacity-60"
        >
          {save.pending ? "Kapatılıyor…" : "Evet, kapat"}
        </button>
        <button
          type="button"
          onClick={() => setIsAsking(false)}
          className={secondaryButton}
        >
          Vazgeç
        </button>
      </div>
    </div>
  );
}
