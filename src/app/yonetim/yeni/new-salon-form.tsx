"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  SaveStatus,
  settingsErrorText,
  useSave,
  type SaveError,
} from "@/app/panel/ayarlar/use-save";
import { BackLink } from "@/components/back-link";
import { Field, primaryButton } from "@/components/form";
import { toSlug } from "@/lib/slug";
import { submitNewSalon } from "../actions";

export function NewSalonForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  /** Follows the name until it is edited by hand. */
  const [typedSlug, setTypedSlug] = useState<string>();
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const { error, saved, pending, run, clear } = useSave();
  const slug = typedSlug ?? toSlug(name);

  const shownAtField: SaveError[] = [
    "invalid_salon_name",
    "invalid_slug",
    "slug_taken",
    "invalid_name",
    "invalid_phone",
    "phone_in_use",
  ];
  const errorFor = (...errors: SaveError[]) =>
    error && errors.includes(error) ? settingsErrorText[error] : undefined;

  return (
    <form
      noValidate
      className="mt-8"
      onChange={clear}
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => submitNewSalon({ name, slug, ownerName, phone }),
          () => router.push("/yonetim", { transitionTypes: ["back"] }),
        );
      }}
    >
      <Field
        label="Salonun adı"
        autoComplete="off"
        value={name}
        onChange={setName}
        error={errorFor("invalid_salon_name")}
      />
      <Field
        label="Sayfa adresi"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={slug}
        onChange={setTypedSlug}
        error={errorFor("invalid_slug", "slug_taken")}
      />
      <p className="-mt-2 mb-5 text-muted">
        Müşteriler randevuyu bu adresten alır. Sonradan değiştirilemez.
      </p>
      <Field
        label="Sahibinin adı"
        autoComplete="off"
        value={ownerName}
        onChange={setOwnerName}
        error={errorFor("invalid_name")}
      />
      <Field
        label="Sahibinin cep numarası"
        type="tel"
        autoComplete="off"
        placeholder="05XX XXX XX XX"
        value={phone}
        onChange={setPhone}
        error={errorFor("invalid_phone", "phone_in_use")}
      />
      <p className="mb-5 text-muted">
        Sahibi panele bu numarayla girer; hizmetlerini, ekibini ve saatlerini
        kendisi ayarlar. Saatler başlangıçta pazar hariç 09:00 - 19:00 olur.
      </p>
      {!(error && shownAtField.includes(error)) && (
        <SaveStatus save={{ error, saved }} savedText="Salon eklendi." />
      )}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Ekleniyor…" : "Salonu ekle"}
      </button>
      <BackLink href="/yonetim">Salonlara dön</BackLink>
    </form>
  );
}
