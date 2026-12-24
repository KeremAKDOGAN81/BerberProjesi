"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { ErrorNote, Field, primaryButton, Select } from "@/components/form";
import type { BookingOptions } from "@/lib/owner-schedule";
import { submitAppointment } from "../owner-actions";
import { ownerErrorText } from "../owner-errors";

export function AppointmentForm({
  options,
  today,
  initialDate,
}: {
  options: BookingOptions;
  today: string;
  initialDate: string;
}) {
  const router = useRouter();
  const services = options.services.filter((service) =>
    options.staff.some((s) => s.serviceIds.includes(service.id)),
  );
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [chosenStaff, setChosenStaff] = useState("");
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<keyof typeof ownerErrorText>();
  const [pending, startTransition] = useTransition();

  const able = options.staff.filter((s) => s.serviceIds.includes(serviceId));
  // Keep the chosen person only while they perform the chosen service.
  const staffId = able.some((s) => s.id === chosenStaff)
    ? chosenStaff
    : (able[0]?.id ?? "");
  const back = `/panel?gun=${date}`;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await submitAppointment({
          serviceId,
          staffId,
          date,
          time,
          customerName: name,
          phone,
        });
        if (result.ok) router.push(back);
        else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  if (services.length === 0) {
    return (
      <p className="mt-8 text-lg">
        Randevu eklemek için önce bir hizmet ve onu yapan bir çalışan gerekir.
      </p>
    );
  }

  const at = (...errors: (typeof error)[]) =>
    error && errors.includes(error) ? ownerErrorText[error] : undefined;
  const inline = at(
    "invalid_name",
    "invalid_phone",
    "invalid_date",
    "invalid_time",
  );

  return (
    <form onSubmit={submit} noValidate className="mt-8">
      <Select
        id="service"
        label="Hizmet"
        value={serviceId}
        onChange={setServiceId}
      >
        {services.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.durationMinutes} dakika)
          </option>
        ))}
      </Select>
      <Select
        id="staff"
        label="Çalışan"
        value={staffId}
        onChange={setChosenStaff}
      >
        {able.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-2 gap-3">
        <Field
          id="date"
          label="Gün"
          type="date"
          min={today}
          value={date}
          onChange={setDate}
          error={at("invalid_date")}
        />
        <Field
          id="time"
          label="Saat"
          type="time"
          step={300}
          value={time}
          onChange={setTime}
          error={error === "invalid_time" ? "Saati yazın." : undefined}
        />
      </div>
      <Field
        id="name"
        label="Müşterinin adı"
        autoComplete="off"
        value={name}
        onChange={setName}
        error={at("invalid_name")}
      />
      <Field
        id="phone"
        label="Cep numarası (isteğe bağlı)"
        type="tel"
        autoComplete="off"
        placeholder="05XX XXX XX XX"
        value={phone}
        onChange={setPhone}
        error={at("invalid_phone")}
      />
      {error && !inline && <ErrorNote>{ownerErrorText[error]}</ErrorNote>}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Ekleniyor…" : "Randevu ekle"}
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
