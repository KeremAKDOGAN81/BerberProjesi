"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_DAYS_AHEAD } from "@/lib/availability";
import type { BookingError } from "@/lib/create-appointment";
import { addDays, isoWeekday } from "@/lib/istanbul-time";
import type { SalonPageData } from "@/lib/salon-page";
import { bookAppointment } from "./actions";

type Step = "service" | "staff" | "time" | "details" | "done";
type Slots = { key: string; times: string[] | null };

const TIME_ZONE = "Europe/Istanbul";
const clock = new Intl.DateTimeFormat("tr-TR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const fullDate = new Intl.DateTimeFormat("tr-TR", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "long",
  weekday: "long",
});
// Plain calendar days are handled as UTC midnights.
const dayPart = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("tr-TR", {
    timeZone: "UTC",
    ...options,
  });
  return (date: string) => format.format(new Date(`${date}T00:00:00Z`));
};
const weekdayName = dayPart({ weekday: "short" });
const monthName = dayPart({ month: "short" });
const longDay = dayPart({ day: "numeric", month: "long", weekday: "long" });

// "TL" in letters: the typeface draws the lira sign much like a pound sign.
const money = (amount: number) =>
  `${new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)} TL`;

const errorText: Record<BookingError | "failed", string> = {
  invalid_name: "Adınızı ve soyadınızı yazın.",
  invalid_phone: "Cep numaranızı 05XX XXX XX XX biçiminde yazın.",
  limit_reached:
    "Bu numarayla bu salonda en fazla 2 aktif randevu alınabilir. Yeni randevu için mevcut randevulardan birinin geçmesi ya da iptal edilmesi gerekir.",
  slot_taken: "Bu saat az önce doldu. Başka bir saat seçin.",
  salon_closed: "Bu salon şu anda internetten randevu almıyor.",
  invalid_request: "Seçiminiz alınamadı. Sayfayı yenileyip yeniden deneyin.",
  failed:
    "Randevu alınamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};

const choiceClass =
  "flex min-h-16 w-full items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3 text-left ring-1 ring-line hover:ring-accent active:bg-accent-soft";
const primaryClass =
  "min-h-14 w-full rounded-xl bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong disabled:opacity-60";

export function BookingFlow({
  slug,
  salon,
  today,
}: {
  slug: string;
  salon: SalonPageData;
  today: string;
}) {
  const [step, setStep] = useState<Step>("service");
  const [serviceId, setServiceId] = useState<string>();
  /** Null means "fark etmez"; undefined means not chosen yet. */
  const [staffId, setStaffId] = useState<string | null>();
  const [date, setDate] = useState(() => firstOpenDay(today, salon));
  const [startsAt, setStartsAt] = useState<string>();
  const [slots, setSlots] = useState<Slots>();
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<BookingError | "failed">();
  const [sending, setSending] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  /** How many history entries this form has added to the page. */
  const historyDepth = useRef(0);

  const service = salon.services.find((s) => s.id === serviceId);
  const staffFor = (id?: string) =>
    salon.staff.filter((s) => id && s.serviceIds.includes(id));
  const staffName =
    staffId === null
      ? "Fark etmez"
      : salon.staff.find((s) => s.id === staffId)?.name;

  const slotsKey = [serviceId, staffId ?? "any", date, attempt].join("|");
  const currentSlots = slots?.key === slotsKey ? slots : undefined;

  // Each step replaces the last one, so take keyboard and reader users along.
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (step !== "time" || !serviceId || staffId === undefined) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ salon: slug, service: serviceId, date });
    if (staffId) query.set("staff", staffId);
    fetch(`/api/slots?${query}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("slots");
        const { times } = (await response.json()) as { times: string[] };
        setSlots({ key: slotsKey, times });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSlots({ key: slotsKey, times: null });
        }
      });
    return () => controller.abort();
  }, [step, slug, serviceId, staffId, date, slotsKey]);

  // A reload starts the form over, so this entry must stand for the first step.
  useEffect(() => {
    window.history.replaceState(
      { ...window.history.state, bookingStep: "service", bookingDepth: 0 },
      "",
    );
  }, []);

  // The phone's back button returns to the previous step, not the previous page.
  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      historyDepth.current = event.state?.bookingDepth ?? 0;
      if (step === "done") return;
      const wanted: Step = event.state?.bookingStep ?? "service";
      // An entry may point past what is still chosen.
      const reachable =
        !serviceId || wanted === "service"
          ? "service"
          : staffId === undefined || wanted === "staff"
            ? "staff"
            : !startsAt || wanted === "time"
              ? "time"
              : "details";
      setError(undefined);
      setStep(reachable);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [step, serviceId, staffId, startsAt]);

  function goTo(next: Step) {
    setError(undefined);
    setStep(next);
    historyDepth.current += 1;
    window.history.pushState(
      { bookingStep: next, bookingDepth: historyDepth.current },
      "",
    );
  }

  /** After booking, back leaves the page instead of reopening the form. */
  function finish() {
    setError(undefined);
    setStep("done");
    if (historyDepth.current > 0) window.history.go(-historyDepth.current);
  }

  function chooseService(id: string) {
    const able = staffFor(id);
    setServiceId(id);
    setStartsAt(undefined);
    // With a single person there is nothing to choose.
    setStaffId(able.length === 1 ? able[0].id : undefined);
    goTo(able.length === 1 ? "time" : "staff");
  }

  function chooseStaff(id: string | null) {
    setStaffId(id);
    setStartsAt(undefined);
    goTo("time");
  }

  function chooseTime(time: string) {
    setStartsAt(time);
    goTo("details");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!serviceId || staffId === undefined || !startsAt || sending) return;
    setSending(true);
    setError(undefined);
    try {
      const result = await bookAppointment({
        salonSlug: slug,
        serviceId,
        staffId,
        startsAt,
        customerName: name,
        phone,
      });
      if (result.ok) {
        setStaffId(result.staffId);
        finish();
      } else if (result.error === "slot_taken") {
        setStartsAt(undefined);
        setAttempt((n) => n + 1);
        goTo("time");
        setError("slot_taken");
      } else {
        setError(result.error);
      }
    } catch {
      setError("failed");
    } finally {
      setSending(false);
    }
  }

  function startOver() {
    setServiceId(undefined);
    setStaffId(undefined);
    setStartsAt(undefined);
    setAttempt((n) => n + 1);
    setError(undefined);
    setStep("service");
  }

  const canChangeStaff = staffFor(serviceId).length > 1;
  const slip = service && (
    <Slip
      done={step === "done"}
      rows={[
        {
          label: "Hizmet",
          value: service.name,
          detail: `${service.durationMinutes} dakika, ${money(service.price)}`,
          onChange: () => goTo("service"),
        },
        ...(staffName && step !== "staff"
          ? [
              {
                label: "Çalışan",
                value: staffName,
                onChange: canChangeStaff ? () => goTo("staff") : undefined,
              },
            ]
          : []),
        ...(startsAt && (step === "details" || step === "done")
          ? [
              {
                label: "Zaman",
                value: `${fullDate.format(new Date(startsAt))}, ${clock.format(new Date(startsAt))}`,
                onChange: () => goTo("time"),
              },
            ]
          : []),
      ]}
    />
  );

  const heading = (text: string) => (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className="mt-8 mb-4 text-xl font-semibold outline-none"
    >
      {text}
    </h2>
  );

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-balance">
        {salon.name}
      </h1>
      {step === "done" ? (
        <>
          {heading("Randevunuz alındı")}
          {slip}
          <p className="mt-6 text-lg">
            {salon.name} sizi bekliyor. Bu ekranın görüntüsünü alıp
            saklayabilirsiniz.
          </p>
          <button
            type="button"
            onClick={startOver}
            className="mt-6 min-h-14 w-full rounded-xl px-6 text-lg font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft"
          >
            Yeni randevu al
          </button>
        </>
      ) : (
        <>
          {step !== "service" && slip}

          {step === "service" && (
            <section>
              {heading("Hizmet seçin")}
              {salon.services.length === 0 && (
                <p>Bu salon henüz hizmet eklemedi. Daha sonra tekrar bakın.</p>
              )}
              <ul className="space-y-3">
                {salon.services.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => chooseService(s.id)}
                      className={choiceClass}
                    >
                      <span>
                        <span className="block text-lg font-semibold">
                          {s.name}
                        </span>
                        <span className="text-muted">
                          {s.durationMinutes} dakika
                        </span>
                      </span>
                      <span className="text-lg font-semibold whitespace-nowrap tabular-nums">
                        {money(s.price)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {step === "staff" && (
            <section>
              {heading("Çalışan seçin")}
              <ul className="space-y-3">
                <li>
                  <button
                    type="button"
                    onClick={() => chooseStaff(null)}
                    className={choiceClass}
                  >
                    <span>
                      <span className="block text-lg font-semibold">
                        Fark etmez
                      </span>
                      <span className="text-muted">
                        Seçtiğiniz saatte boş olan biri atanır
                      </span>
                    </span>
                  </button>
                </li>
                {staffFor(serviceId).map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => chooseStaff(s.id)}
                      className={choiceClass}
                    >
                      <span className="text-lg font-semibold">{s.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {step === "time" && (
            <section>
              {heading("Gün ve saat seçin")}
              {error && <ErrorNote>{errorText[error]}</ErrorNote>}
              <DayPicker
                today={today}
                selected={date}
                openWeekdays={salon.openWeekdays}
                onSelect={(day) => {
                  setError(undefined);
                  setDate(day);
                }}
              />
              <h3 className="mt-6 mb-3 text-lg font-semibold">
                {longDay(date)}
              </h3>
              <div aria-live="polite">
                {!currentSlots && (
                  <p className="text-muted">Boş saatlere bakılıyor…</p>
                )}
                {currentSlots?.times === null && (
                  <>
                    <p>
                      Saatler yüklenemedi. İnternet bağlantınızı kontrol edin.
                    </p>
                    <button
                      type="button"
                      onClick={() => setAttempt((n) => n + 1)}
                      className="mt-3 min-h-12 rounded-xl px-5 font-semibold text-accent ring-1 ring-accent"
                    >
                      Yeniden dene
                    </button>
                  </>
                )}
                {currentSlots?.times?.length === 0 && (
                  <p>Bu günde boş saat yok. Başka bir gün seçin.</p>
                )}
                {!!currentSlots?.times?.length && (
                  <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {currentSlots.times.map((time) => (
                      <li key={time}>
                        <button
                          type="button"
                          onClick={() => chooseTime(time)}
                          className="min-h-13 w-full rounded-xl bg-surface text-lg font-semibold ring-1 ring-line hover:ring-accent active:bg-accent-soft"
                        >
                          {clock.format(new Date(time))}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {step === "details" && (
            <form onSubmit={submit} noValidate>
              {heading("Bilgilerinizi yazın")}
              <Field
                id="customer-name"
                label="Ad soyad"
                value={name}
                onChange={setName}
                autoComplete="name"
                error={
                  error === "invalid_name" ? errorText.invalid_name : undefined
                }
              />
              <Field
                id="customer-phone"
                label="Cep numarası"
                value={phone}
                onChange={setPhone}
                type="tel"
                autoComplete="tel"
                placeholder="05XX XXX XX XX"
                error={
                  error === "invalid_phone"
                    ? errorText.invalid_phone
                    : undefined
                }
              />
              {error && error !== "invalid_name" && error !== "invalid_phone" && (
                <ErrorNote>{errorText[error]}</ErrorNote>
              )}
              <button
                type="submit"
                disabled={sending}
                className={`mt-2 ${primaryClass}`}
              >
                {sending ? "Randevu alınıyor…" : "Randevuyu al"}
              </button>
            </form>
          )}
        </>
      )}
    </>
  );
}

function firstOpenDay(today: string, salon: SalonPageData): string {
  for (let i = 0; i < 7; i++) {
    const day = addDays(today, i);
    if (salon.openWeekdays.includes(isoWeekday(day))) return day;
  }
  return today;
}

type SlipRow = {
  label: string;
  value: string;
  detail?: string;
  onChange?: () => void;
};

/** The appointment slip: fills in as choices are made, ends as the receipt. */
function Slip({ rows, done }: { rows: SlipRow[]; done: boolean }) {
  return (
    <dl className={`slip mt-6 px-5 pt-2 pb-6 ${done ? "slip-done" : ""}`}>
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center justify-between gap-4 border-b border-dashed border-current/25 py-3 last:border-0"
        >
          <div>
            <dt className="text-sm opacity-80">{row.label}</dt>
            <dd className="text-lg leading-snug font-semibold">
              {row.value}
              {row.detail && (
                <span className="block text-base font-normal opacity-80">
                  {row.detail}
                </span>
              )}
            </dd>
          </div>
          {!done && row.onChange && (
            <dd>
              <button
                type="button"
                onClick={row.onChange}
                aria-label={`${row.label} seçimini değiştir`}
                className="-mr-3 min-h-12 px-3 font-semibold text-accent underline-offset-4 hover:underline"
              >
                Değiştir
              </button>
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

function DayPicker({
  today,
  selected,
  openWeekdays,
  onSelect,
}: {
  today: string;
  selected: string;
  openWeekdays: number[];
  onSelect: (date: string) => void;
}) {
  const days = Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) =>
    addDays(today, i),
  );
  return (
    <ul className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 py-1">
      {days.map((day) => {
        const isOpen = openWeekdays.includes(isoWeekday(day));
        const isSelected = day === selected;
        return (
          <li key={day} className="snap-start">
            <button
              type="button"
              disabled={!isOpen}
              aria-pressed={isSelected}
              aria-label={`${longDay(day)}${isOpen ? "" : ", kapalı"}`}
              onClick={() => onSelect(day)}
              className={`flex min-h-20 w-16 flex-col items-center justify-center rounded-xl ${
                isSelected
                  ? "bg-accent text-white"
                  : isOpen
                    ? "bg-surface ring-1 ring-line hover:ring-accent"
                    : "text-muted"
              }`}
            >
              <span className="text-sm">
                {day === today ? "Bugün" : weekdayName(day)}
              </span>
              <span className="text-xl leading-tight font-semibold tabular-nums">
                {Number(day.slice(8))}
              </span>
              <span className="text-sm">
                {isOpen ? monthName(day) : "Kapalı"}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  ...input
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  autoComplete: string;
  placeholder?: string;
}) {
  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-2 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-14 w-full rounded-xl bg-surface px-4 text-lg ring-1 ring-line placeholder:text-muted aria-invalid:ring-2 aria-invalid:ring-danger"
        {...input}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function ErrorNote({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl bg-surface px-4 py-3 text-danger ring-1 ring-danger"
    >
      {children}
    </p>
  );
}
