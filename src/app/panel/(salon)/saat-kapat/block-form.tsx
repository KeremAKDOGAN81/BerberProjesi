"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { BackLink } from "@/components/back-link";
import { ErrorNote, Field, primaryButton, Select } from "@/components/form";
import type { BookingOptions } from "@/lib/owner-schedule";
import { submitBlock } from "../owner-actions";
import { ownerErrorText } from "../owner-errors";

const EVERYONE = "";

export function BlockForm({
  staff,
  today,
  initialDate,
}: {
  staff: BookingOptions["staff"];
  today: string;
  initialDate: string;
}) {
  const router = useRouter();
  const [staffId, setStaffId] = useState(staff[0]?.id ?? EVERYONE);
  const [date, setDate] = useState(initialDate);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState<keyof typeof ownerErrorText>();
  const [pending, startTransition] = useTransition();
  const back = `/panel?gun=${date}`;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await submitBlock({
          staffId: staffId === EVERYONE ? null : staffId,
          date,
          from,
          to,
        });
        if (result.ok) router.push(back, { transitionTypes: ["back"] });
        else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="desk mt-8">
      <div className="lg:grid lg:grid-cols-2 lg:gap-5">
        <Select label="Kimin" value={staffId} onChange={setStaffId}>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          <option value={EVERYONE}>Bütün ekip</option>
        </Select>
        <Field
          label="Gün"
          type="date"
          min={today}
          value={date}
          onChange={setDate}
          error={error === "invalid_date" ? ownerErrorText[error] : undefined}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:gap-5">
        <Field
          label="Başlangıç"
          type="time"
          step={300}
          value={from}
          onChange={setFrom}
        />
        <Field
          label="Bitiş"
          type="time"
          step={300}
          value={to}
          onChange={setTo}
        />
      </div>
      {error && error !== "invalid_date" && (
        <ErrorNote>{ownerErrorText[error]}</ErrorNote>
      )}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Kapatılıyor…" : "Saatleri kapat"}
      </button>
      <BackLink href={back}>Takvime dön</BackLink>
    </form>
  );
}
