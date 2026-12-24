"use client";

import { useState } from "react";
import { Field, primaryButton, secondaryButton } from "@/components/form";
import {
  submitLoginPhone,
  submitStaffActive,
  submitStaffDetails,
  submitStaffServices,
} from "../../team-actions";
import { SaveStatus, stillBooked, useSave } from "@/components/use-save";

const checkRow = "flex min-h-12 cursor-pointer items-center gap-3 text-lg";
const checkBox = "size-6 shrink-0 accent-accent";

function SaveButton({ pending }: { pending: boolean }) {
  return (
    <button type="submit" disabled={pending} className={primaryButton}>
      {pending ? "Kaydediliyor…" : "Kaydet"}
    </button>
  );
}

export function DetailsForm({
  id,
  ...initial
}: {
  id: string;
  name: string;
  isBookable: boolean;
}) {
  const [name, setName] = useState(initial.name);
  const [isBookable, setIsBookable] = useState(initial.isBookable);
  const save = useSave();
  return (
    <form
      noValidate
      onChange={save.clear}
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitStaffDetails(id, { name, isBookable }));
      }}
    >
      <Field label="Adı" autoComplete="off" value={name} onChange={setName} />
      <label className={`mb-5 ${checkRow}`}>
        <input
          type="checkbox"
          checked={isBookable}
          onChange={(event) => setIsBookable(event.target.checked)}
          className={checkBox}
        />
        Müşteriler bu kişiden randevu alabilir
      </label>
      <SaveStatus save={save} />
      <SaveButton pending={save.pending} />
    </form>
  );
}

export function ServicesForm({
  id,
  services,
  performed,
}: {
  id: string;
  services: { id: string; name: string }[];
  performed: string[];
}) {
  const [chosen, setChosen] = useState(performed);
  const save = useSave();
  if (services.length === 0) {
    return (
      <p>Önce Ayarlar sayfasındaki Hizmetler bölümünden hizmet ekleyin.</p>
    );
  }
  return (
    <form
      onChange={save.clear}
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitStaffServices(id, chosen));
      }}
    >
      <ul className="mb-5">
        {services.map((service) => (
          <li key={service.id}>
            <label className={checkRow}>
              <input
                type="checkbox"
                checked={chosen.includes(service.id)}
                onChange={(event) =>
                  setChosen(
                    event.target.checked
                      ? [...chosen, service.id]
                      : chosen.filter((other) => other !== service.id),
                  )
                }
                className={checkBox}
              />
              {service.name}
            </label>
          </li>
        ))}
      </ul>
      <SaveStatus save={save} />
      <SaveButton pending={save.pending} />
    </form>
  );
}

export function LoginForm({ id, phone }: { id: string; phone: string }) {
  const [typed, setTyped] = useState(phone);
  const save = useSave();
  return (
    <form
      noValidate
      onChange={save.clear}
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitLoginPhone(id, typed));
      }}
    >
      <Field
        label="Giriş numarası"
        type="tel"
        autoComplete="off"
        placeholder="05XX XXX XX XX"
        value={typed}
        onChange={setTyped}
      />
      <p className="mb-5 text-muted">
        Bu numarayla takvimi görebilir, hiçbir şeyi değiştiremez. Girişini
        kapatmak için numarayı silip kaydedin.
      </p>
      <SaveStatus save={save} />
      <SaveButton pending={save.pending} />
    </form>
  );
}

export function MembershipControls({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const save = useSave();
  const affected = save.saved?.affected ?? 0;
  const change = (active: boolean) =>
    save.run(
      () => submitStaffActive(id, active),
      () => setConfirming(false),
    );

  return (
    <div className="mt-8">
      <SaveStatus
        save={save}
        savedText={
          isActive ? "Yeniden ekipte." : affected ? stillBooked(affected) : ""
        }
      />
      {confirming ? (
        <div className="rounded-xl bg-surface p-4 ring-1 ring-line">
          <p className="mb-4 text-lg">
            Müşteriler artık bu kişiyi seçemez, kendisi de panele giremez.
            Alınmış randevular takvimde kalır.
          </p>
          <div className="grid gap-3">
            <button
              type="button"
              disabled={save.pending}
              className={primaryButton}
              onClick={() => change(false)}
            >
              Evet, çıkar
            </button>
            <button
              type="button"
              disabled={save.pending}
              className={secondaryButton}
              onClick={() => setConfirming(false)}
            >
              Vazgeç
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={save.pending}
          className={secondaryButton}
          onClick={() => (isActive ? setConfirming(true) : change(true))}
        >
          {isActive ? "Ekipten çıkar" : "Yeniden ekibe al"}
        </button>
      )}
    </div>
  );
}
