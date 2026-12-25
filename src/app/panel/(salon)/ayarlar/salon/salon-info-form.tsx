"use client";

import { useState } from "react";
import { Field, primaryButton } from "@/components/form";
import { SaveStatus, settingsErrorText, useSave } from "@/components/use-save";
import { formatPhone } from "@/lib/format";
import type { SalonInfo } from "@/lib/salon-info";
import { submitSalonInfo } from "./actions";

export function SalonInfoForm({ info }: { info: SalonInfo }) {
  const [name, setName] = useState(info.name);
  const [phone, setPhone] = useState(info.phone ? formatPhone(info.phone) : "");
  const [address, setAddress] = useState(info.address ?? "");
  const [instagram, setInstagram] = useState(info.instagram ?? "");
  const save = useSave();

  const at = (error: keyof typeof settingsErrorText) =>
    save.error === error ? settingsErrorText[error] : undefined;
  const isInline =
    at("invalid_salon_name") ??
    at("invalid_salon_phone") ??
    at("invalid_address") ??
    at("invalid_instagram");

  return (
    <form
      noValidate
      className="desk"
      onChange={save.clear}
      onSubmit={(event) => {
        event.preventDefault();
        save.run(() => submitSalonInfo({ name, phone, address, instagram }));
      }}
    >
      <div className="lg:grid lg:grid-cols-2 lg:gap-5">
        <Field
          label="Salonun adı"
          autoComplete="off"
          value={name}
          onChange={setName}
          error={at("invalid_salon_name")}
        />
        <Field
          label="Telefon"
          type="tel"
          autoComplete="off"
          placeholder="0380 XXX XX XX"
          value={phone}
          onChange={setPhone}
          error={at("invalid_salon_phone")}
        />
      </div>
      <Field
        label="Adres"
        autoComplete="off"
        placeholder="Mahalle, cadde, numara, ilçe, il"
        value={address}
        onChange={setAddress}
        error={at("invalid_address")}
      />
      <Field
        label="Instagram"
        autoComplete="off"
        autoCapitalize="none"
        placeholder="@hesabiniz"
        value={instagram}
        onChange={setInstagram}
        error={at("invalid_instagram")}
      />
      {!isInline && <SaveStatus save={save} />}
      <button type="submit" disabled={save.pending} className={primaryButton}>
        {save.pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
