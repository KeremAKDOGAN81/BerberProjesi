"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { BackLink } from "@/components/back-link";
import { ErrorNote, Field, primaryButton, Select } from "@/components/form";
import { Recap } from "@/components/recap";
import { settingsErrorText, type SaveError } from "@/components/use-save";
import { formatDay } from "@/lib/format";
import { isCalendarDate } from "@/lib/istanbul-time";
import type { BookingOptions } from "@/lib/owner-schedule";
import { submitTimeOff } from "../ayarlar/team-actions";
import { submitBlock } from "../owner-actions";
import { ownerErrorText } from "../owner-errors";

const EVERYONE = "";
type Length = "hours" | "day";

const lengths: { value: Length; label: string }[] = [
  { value: "hours", label: "Birkaç saat" },
  { value: "day", label: "Bütün gün" },
];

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
  const [length, setLength] = useState<Length>("hours");
  const [staffId, setStaffId] = useState(staff[0]?.id ?? EVERYONE);
  const [date, setDate] = useState(initialDate);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState<{ isDate: boolean; text: string }>();
  const [pending, startTransition] = useTransition();
  const back = `/panel?gun=${date}`;
  const who = staffId === EVERYONE ? null : staffId;

  /** Taken hours cannot be closed. */
  async function closeHours() {
    const result = await submitBlock({ staffId: who, date, from, to });
    if (result.ok) return back;
    setError({
      isDate: result.error === "invalid_date",
      text: ownerErrorText[result.error],
    });
  }
  /** A whole day can: someone who is ill cannot come, whoever has booked. */
  async function closeDay() {
    const result = await submitTimeOff(who, { firstDay: date, lastDay: date });
    if (result.ok) return result.affected ? "/panel/izinli-randevular" : back;
    const error: SaveError = result.error;
    setError({
      isDate: error === "invalid_date",
      text: settingsErrorText[error],
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      setError(undefined);
      try {
        const next = await (length === "day" ? closeDay() : closeHours());
        if (next) {
          router.push(next, {
            transitionTypes: [next === back ? "back" : "forward"],
          });
        }
      } catch {
        setError({ isDate: false, text: ownerErrorText.failed });
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="desk desk-recap">
      <div>
        <fieldset className="mb-6">
          <legend className="sr-only">Ne kadar</legend>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-accent-soft p-1 lg:max-w-md">
            {lengths.map(({ value, label }) => (
              <label
                key={value}
                className="flex min-h-12 cursor-pointer items-center justify-center rounded-full font-semibold text-accent transition-colors has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name="length"
                  value={value}
                  checked={length === value}
                  onChange={() => {
                    setLength(value);
                    setError(undefined);
                  }}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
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
            error={error?.isDate ? error.text : undefined}
          />
        </div>
        {length === "hours" ? (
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
        ) : (
          <p className="arrive mb-6 text-muted">
            Hastalık ya da izin için. O güne alınmış randevular varsa sonraki
            ekranda görür, oradan taşır ya da iptal edersiniz. Bu izni sonra{" "}
            {who ? "Ekip sayfasından" : "Salonun saatleri sayfasından"}{" "}
            kaldırabilirsiniz.
          </p>
        )}
      </div>
      <Recap
        isWideOnly
        label="Kapanacak"
        title={
          length === "day"
            ? "Bütün gün"
            : from && to
              ? `${from} - ${to}`
              : "Saatleri yazın"
        }
        lines={[
          isCalendarDate(date) && formatDay(date),
          staff.find((s) => s.id === staffId)?.name ?? "Bütün ekip",
        ]}
      />
      <div>
        {error && !error.isDate && <ErrorNote>{error.text}</ErrorNote>}
        <div className="lg:flex lg:items-center lg:gap-6">
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending
              ? "Kapatılıyor…"
              : length === "day"
                ? "Günü kapat"
                : "Saatleri kapat"}
          </button>
          <BackLink href={back}>Takvime dön</BackLink>
        </div>
      </div>
    </form>
  );
}
