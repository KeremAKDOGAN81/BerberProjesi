"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { Field, primaryButton } from "@/components/form";
import { submitNewStaff } from "../../team-actions";
import { SaveStatus, settingsErrorText, useSave } from "@/components/use-save";

export function NewStaffForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const { error, saved, pending, run } = useSave();
  const nameError = error === "invalid_name";
  const phoneError = error === "invalid_phone" || error === "phone_in_use";

  return (
    <form
      noValidate
      className="desk mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => submitNewStaff({ name, phone }),
          ({ id }) =>
            router.push(`/panel/ayarlar/ekip/${id}`, {
              transitionTypes: ["forward"],
            }),
        );
      }}
    >
      <Field
        label="Çalışanın adı"
        autoComplete="off"
        value={name}
        onChange={setName}
        error={nameError ? settingsErrorText[error] : undefined}
      />
      <Field
        label="Cep numarası (isteğe bağlı)"
        type="tel"
        autoComplete="off"
        placeholder="05XX XXX XX XX"
        value={phone}
        onChange={setPhone}
        error={phoneError ? settingsErrorText[error] : undefined}
      />
      <p className="mb-5 text-muted">
        Numarasını yazarsanız çalışan panele girip takvimi görebilir, ama hiçbir
        şeyi değiştiremez. Hizmetlerini ve saatlerini sonraki sayfada
        ayarlarsınız.
      </p>
      {!nameError && !phoneError && (
        <SaveStatus save={{ error, saved }} savedText="Çalışan eklendi." />
      )}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Ekleniyor…" : "Çalışan ekle"}
      </button>
      <BackLink href="/panel/ayarlar/ekip">Ekibe dön</BackLink>
    </form>
  );
}
