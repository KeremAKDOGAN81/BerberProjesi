"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { BackLink } from "@/components/back-link";
import { ErrorNote, Field, primaryButton, Select } from "@/components/form";
import { formatClock, formatDay } from "@/lib/format";
import { istanbulDate } from "@/lib/istanbul-time";
import type { MovableAppointment } from "@/lib/move-appointment";
import { loadFreeMoveTimes, submitMove } from "../../owner-actions";
import { ownerErrorText } from "../../owner-errors";

const LEAVE_LIST = "/panel/izinli-randevular";

export function MoveForm({
  appointment,
  today,
  backToLeave = false,
}: {
  appointment: MovableAppointment;
  today: string;
  /** Opened from the list of appointments that fall on someone's leave. */
  backToLeave?: boolean;
}) {
  const router = useRouter();
  const { id, staff } = appointment;
  const oldDate = istanbulDate(new Date(appointment.startsAt));
  const oldTime = formatClock(appointment.startsAt);
  // Someone who has left the team can no longer take it.
  const oldStaff = staff.find((s) => s.id === appointment.staffId);
  const [staffId, setStaffId] = useState((oldStaff ?? staff[0])?.id ?? "");
  const [date, setDate] = useState(oldDate);
  const [time, setTime] = useState(oldTime);
  const [free, setFree] = useState<{ key: string; times: string[] }>();
  const [error, setError] = useState<keyof typeof ownerErrorText>();
  const [pending, startTransition] = useTransition();

  const key = `${staffId} ${date}`;
  const isSame =
    staffId === appointment.staffId && date === oldDate && time === oldTime;

  // Only a help for choosing: the owner may type any other time.
  useEffect(() => {
    let isCurrent = true;
    loadFreeMoveTimes(id, { staffId, date })
      .catch(() => [])
      .then((times) => {
        if (isCurrent) setFree({ key: `${staffId} ${date}`, times });
      });
    return () => {
      isCurrent = false;
    };
  }, [id, staffId, date]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || isSame) return;
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await submitMove(id, { staffId, date, time });
        if (result.ok) {
          router.push(backToLeave ? LEAVE_LIST : `/panel?gun=${date}`, {
            transitionTypes: ["back"],
          });
        } else setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  if (staff.length === 0) {
    return (
      <>
        <p className="mt-8 text-lg">
          Bu hizmeti yapan kimse yok. Önce Ayarlar bölümünden bir çalışana bu
          hizmeti verin.
        </p>
        <BackLink href={`/panel?gun=${oldDate}`}>Takvime dön</BackLink>
      </>
    );
  }

  const at = (wanted: typeof error) =>
    error === wanted && error ? ownerErrorText[error] : undefined;
  const isInline = error === "invalid_date" || error === "invalid_time";

  return (
    <form onSubmit={submit} noValidate className="desk mt-8">
      <div className="slip mb-6 px-6 py-4">
        <p className="text-xl leading-snug font-bold break-words">
          {appointment.customerName}
        </p>
        <p>
          {appointment.serviceName}, {appointment.durationMinutes} dakika
        </p>
        <p className="mt-2 font-semibold">
          Şu an: {formatDay(oldDate)} {oldTime}
          {oldStaff && `, ${oldStaff.name}`}
        </p>
      </div>

      <Select label="Çalışan" value={staffId} onChange={setStaffId}>
        {staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-2 gap-3 lg:gap-5">
        <Field
          label="Yeni gün"
          type="date"
          min={today}
          value={date}
          onChange={setDate}
          error={at("invalid_date")}
        />
        <Field
          label="Yeni saat"
          type="time"
          step={300}
          value={time}
          onChange={setTime}
          error={error === "invalid_time" ? "Saati yazın." : undefined}
        />
      </div>

      <div className="mb-6 min-h-24" aria-live="polite">
        <h2 className="font-semibold">Boş saatler</h2>
        {free?.key !== key ? (
          <p className="late mt-2 text-muted">Bakılıyor…</p>
        ) : free.times.length === 0 ? (
          <p className="mt-2 text-muted">
            Bu günde boş saat yok. Başka bir gün seçin ya da saati kendiniz
            yazın.
          </p>
        ) : (
          <ul
            key={key}
            className="strip arrive -mx-5 mt-1 flex gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:px-0"
          >
            {free.times.map((startsAt) => {
              const clock = formatClock(startsAt);
              return (
                <li key={startsAt} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={clock === time}
                    onClick={() => setTime(clock)}
                    className="min-h-12 rounded-full bg-accent-soft px-4 text-lg font-semibold text-accent hover:ring-1 hover:ring-accent aria-pressed:bg-accent aria-pressed:text-white"
                  >
                    {clock}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {error && !isInline && <ErrorNote>{ownerErrorText[error]}</ErrorNote>}
      <button
        type="submit"
        disabled={pending || isSame}
        className={primaryButton}
      >
        {pending ? "Taşınıyor…" : "Randevuyu taşı"}
      </button>
      <p className="mt-3 text-muted">
        {isSame
          ? "Yeni bir gün, saat ya da çalışan seçin."
          : appointment.hasPhone
            ? "Müşteriye değişiklik SMS ile bildirilir."
            : "Müşterinin numarası yazılı değil. Yeni saati kendiniz haber verin."}
      </p>
      <BackLink href={backToLeave ? LEAVE_LIST : `/panel?gun=${oldDate}`}>
        {backToLeave ? "Listeye dön" : "Takvime dön"}
      </BackLink>
    </form>
  );
}
