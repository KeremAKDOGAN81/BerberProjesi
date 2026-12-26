"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { BackLink } from "@/components/back-link";
import { ErrorNote, Field, primaryButton, Select } from "@/components/form";
import { Recap } from "@/components/recap";
import { formatClock, formatDay } from "@/lib/format";
import { isCalendarDate, istanbulDate } from "@/lib/istanbul-time";
import type { MovableAppointment } from "@/lib/move-appointment";
import { loadFreeMoveTimes, submitMove } from "../../owner-actions";
import { ownerErrorText } from "../../owner-errors";

/** "24 Aralık Perşembe 15:00, Usta Bir", as far as it has been filled in. */
const words = (date: string, time: string, name?: string) =>
  [
    [isCalendarDate(date) && formatDay(date), time].filter(Boolean).join(" "),
    name,
  ]
    .filter(Boolean)
    .join(", ");

export function MoveForm({
  appointment,
  today,
  listHref,
}: {
  appointment: MovableAppointment;
  today: string;
  /** The list it was opened from, when that was not the calendar. */
  listHref?: string;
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
          router.push(listHref ?? `/panel?gun=${date}`, {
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
        <p className="text-lg">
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
    <form onSubmit={submit} noValidate className="desk desk-recap">
      <Recap
        label={isSame ? "Taşınacak randevu" : "Yeni saati"}
        before={isSame ? undefined : words(oldDate, oldTime, oldStaff?.name)}
        title={words(date, time, staff.find((s) => s.id === staffId)?.name)}
        lines={[
          appointment.customerName,
          `${appointment.serviceName}, ${appointment.durationMinutes} dakika`,
        ]}
      />
      <div>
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
      </div>
      <div>
        {error && !isInline && <ErrorNote>{ownerErrorText[error]}</ErrorNote>}
        <div className="lg:flex lg:items-center lg:gap-6">
          <button
            type="submit"
            disabled={pending || isSame}
            className={primaryButton}
          >
            {pending ? "Taşınıyor…" : "Randevuyu taşı"}
          </button>
          <BackLink href={listHref ?? `/panel?gun=${oldDate}`}>
            {listHref ? "Listeye dön" : "Takvime dön"}
          </BackLink>
        </div>
        <p className="mt-3 text-muted">
          {isSame
            ? "Yeni bir gün, saat ya da çalışan seçin."
            : appointment.hasPhone
              ? "Müşteriye değişiklik SMS ile bildirilir."
              : "Müşterinin numarası yazılı değil. Yeni saati kendiniz haber verin."}
        </p>
      </div>
    </form>
  );
}
