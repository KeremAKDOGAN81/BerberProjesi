"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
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
        if (result.ok) router.push(back);
        else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8">
      <Select id="staff" label="Kimin" value={staffId} onChange={setStaffId}>
        {staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
        <option value={EVERYONE}>Bütün ekip</option>
      </Select>
      <Field
        id="date"
        label="Gün"
        type="date"
        min={today}
        value={date}
        onChange={setDate}
        error={error === "invalid_date" ? ownerErrorText[error] : undefined}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          id="from"
          label="Başlangıç"
          type="time"
          step={300}
          value={from}
          onChange={setFrom}
        />
        <Field
          id="to"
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
      <Link
        href={back}
        className="mt-3 flex min-h-12 items-center justify-center font-semibold text-accent underline-offset-4 hover:underline"
      >
        Takvime dön
      </Link>
    </form>
  );
}
