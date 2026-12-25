"use client";

import { useState } from "react";
import { SaveStatus, settingsErrorText, useSave } from "@/components/use-save";
import { Field, primaryButton, secondaryButton } from "@/components/form";
import { formatPhone } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { addMonths } from "@/lib/subscription";
import {
  submitOwnerPhone,
  submitSubscription,
  submitSubscriptionEnd,
} from "./actions";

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

/** The last day a salon has paid for. Empty for no end. */
export function SubscriptionEndForm({
  salonId,
  endsOn,
  today,
}: {
  salonId: string;
  endsOn: string | null;
  today: string;
}) {
  const [typed, setTyped] = useState(endsOn ?? "");
  const save = useSave();
  const isWrong = save.error === "invalid_end_date";
  const change = (date: string) => {
    setTyped(date);
    save.clear();
  };
  // Whoever pays early does not lose the days that are left.
  const from = typed > today ? typed : today;
  return (
    <form
      noValidate
      className="mt-3 mb-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitSubscriptionEnd(salonId, typed || null));
      }}
    >
      <Field
        label="Aboneliğin son günü"
        type="date"
        min={today}
        value={typed}
        onChange={change}
        error={isWrong ? settingsErrorText.invalid_end_date : undefined}
      />
      <div className="-mt-2 mb-4 grid grid-cols-2 gap-2">
        {[
          { months: 1, label: "1 ay ekle" },
          { months: 12, label: "1 yıl ekle" },
        ].map(({ months, label }) => (
          <button
            key={months}
            type="button"
            onClick={() => change(addMonths(from, months))}
            className="min-h-12 rounded-xl bg-accent-soft px-4 font-semibold text-accent hover:ring-1 hover:ring-accent"
          >
            {label}
          </button>
        ))}
      </div>
      {!isWrong && <SaveStatus save={save} />}
      {typed !== (endsOn ?? "") ? (
        <button type="submit" disabled={save.pending} className={primaryButton}>
          {save.pending
            ? "Kaydediliyor…"
            : typed
              ? "Son günü kaydet"
              : "Süresiz yap"}
        </button>
      ) : (
        !typed && <p className="text-muted">Şu anda süresiz. Bitiş günü yok.</p>
      )}
    </form>
  );
}

export function SubscriptionControls({
  salonId,
  isActive,
  isOver = false,
}: {
  salonId: string;
  isActive: boolean;
  /** The last day has passed. */
  isOver?: boolean;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const save = useSave();
  const change = (next: boolean) =>
    save.run(
      () => submitSubscription(salonId, next),
      () => setIsAsking(false),
    );
  if (isOver) {
    return (
      <p className="text-danger">
        Süresi dolduğu için yeni randevu alınmıyor. Yukarıya yeni bir son gün
        yazın.
      </p>
    );
  }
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
