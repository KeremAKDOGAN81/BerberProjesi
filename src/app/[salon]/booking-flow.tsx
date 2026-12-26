"use client";

import {
  addTransitionType,
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import Link from "next/link";
import { flushSync } from "react-dom";
import { CodeForm, codeErrorText } from "@/components/code-form";
import {
  ErrorNote,
  Field,
  primaryButton,
  secondaryButton,
} from "@/components/form";
import { Scene, type Direction } from "@/components/motion";
import { PriceRow } from "@/components/price-row";
import { PrivacyNote } from "@/components/privacy";
import { Icon } from "@/components/icons";
import { Sign } from "@/components/sign";
import { Slip, SlipMorph } from "@/components/slip";
import { Stage } from "@/components/stage";
import { MAX_DAYS_AHEAD } from "@/lib/availability";
import { calendarFile } from "@/lib/calendar-file";
import { formatClock, formatDay, formatMoney, formatPhone } from "@/lib/format";
import { addDays, istanbulDate, isoWeekday } from "@/lib/istanbul-time";
import type { NextFreeTimes } from "@/lib/next-free-times";
import { normalizePhone } from "@/lib/phone";
import type { SalonPageData } from "@/lib/salon-page";
import type { VerifiedBookingResult } from "@/lib/verified-booking";
import { submitBooking, submitBookingCode } from "./actions";
import { Contact } from "./contact";
import { rememberBooking, useLastBooking } from "./last-booking";
import { OpeningHours, Team, Welcome } from "./welcome";

const steps = ["service", "staff", "time", "details", "code", "done"] as const;
type Step = (typeof steps)[number];
type BookingProblem =
  | Exclude<Extract<VerifiedBookingResult, { ok: false }>["error"], "code_sent">
  | "failed";
type Slots = { key: string; times: string[] | null };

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
const weekDays = Array.from({ length: 7 }, (_, i) =>
  weekdayName(addDays("2027-01-04", i)),
);

const errorText: Record<BookingProblem, string> = {
  ...codeErrorText,
  invalid_name: "Adınızı ve soyadınızı yazın.",
  limit_reached:
    "Bu numarayla bu salonda en fazla 2 aktif randevu alınabilir. Yeni randevu için mevcut randevulardan birinin geçmesi ya da iptal edilmesi gerekir.",
  slot_taken: "Bu saat artık alınamıyor. Başka bir saat seçin.",
  salon_closed: "Bu salon şu anda internetten randevu almıyor.",
  invalid_request: "Seçiminiz alınamadı. Sayfayı yenileyip yeniden deneyin.",
  failed:
    "Randevu alınamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};

const choiceClass =
  "slide-on flex min-h-18 w-full items-center justify-between gap-4 px-5 py-3 text-left hover:bg-accent-soft active:bg-accent-soft";

export function BookingFlow({
  slug,
  salon,
  today,
  nextTimes,
}: {
  slug: string;
  salon: SalonPageData;
  today: string;
  /** May arrive later than the page. */
  nextTimes?: Promise<NextFreeTimes>;
}) {
  const [step, setStep] = useState<Step>("service");
  const [serviceId, setServiceId] = useState<string>();
  /** Null means "fark etmez"; undefined means not chosen yet. */
  const [staffId, setStaffId] = useState<string | null>();
  /** Someone picked from the team before any service. */
  const [preferredId, setPreferredId] = useState<string>();
  const [date, setDate] = useState(() => firstOpenDay(today, salon));
  const [startsAt, setStartsAt] = useState<string>();
  const [slots, setSlots] = useState<Slots>();
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  /** The number a code went to, and the one already verified. */
  const [codeSentTo, setCodeSentTo] = useState<string>();
  const [verifiedPhone, setVerifiedPhone] = useState<string>();
  /** Counts presses of "Randevu al", which light up the services. */
  const [invited, setInvited] = useState(0);
  const [error, setError] = useState<BookingProblem>();
  const [sending, setSending] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  /** How many history entries this form has added to the page. */
  const historyDepth = useRef(0);
  const isBooked = useRef(false);

  const last = useLastBooking(slug);

  const service = salon.services.find((s) => s.id === serviceId);
  const staffFor = (id?: string) =>
    salon.staff.filter((s) => id && s.serviceIds.includes(id));
  const preferred = salon.staff.find((s) => s.id === preferredId);
  const staffName =
    staffId === null
      ? "Fark etmez"
      : salon.staff.find((s) => s.id === staffId)?.name;

  // Left out once the salon no longer has that service.
  const lastService = salon.services.find((s) => s.id === last?.serviceId);
  const lastPerson = staffFor(lastService?.id).find(
    (s) => s.id === last?.staffId,
  );

  const slotsKey = [serviceId, staffId ?? "any", date, attempt].join("|");
  const currentSlots = slots?.key === slotsKey ? slots : undefined;

  // Each step replaces the last one, so take keyboard and reader users along.
  // Before paint, so the steps slide between their final positions.
  useLayoutEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    // The code goes straight into its field.
    if (step !== "code") headingRef.current?.focus({ preventScroll: true });
    // The first step sits below the welcome.
    if (step === "service") headingRef.current?.scrollIntoView?.();
    else window.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (step !== "time" || !serviceId || staffId === undefined) return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      salon: slug,
      service: serviceId,
      date,
    });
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

  // After booking, back leaves the page instead of reopening the form. Going
  // back any sooner would cut the move to the receipt short.
  useEffect(() => {
    if (step !== "done" || historyDepth.current === 0) return;
    const depth = historyDepth.current;
    historyDepth.current = 0;
    window.history.go(-depth);
  }, [step]);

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
      if (isBooked.current) return;
      const wanted: Step = event.state?.bookingStep ?? "service";
      // An entry may point past what is still chosen.
      const reachable =
        !serviceId || wanted === "service"
          ? "service"
          : staffId === undefined || wanted === "staff"
            ? "staff"
            : !startsAt || wanted === "time"
              ? "time"
              : wanted === "details" || codeSentTo !== phone
                ? "details"
                : "code";
      setError(undefined);
      setStep(reachable);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [serviceId, staffId, startsAt, codeSentTo, phone]);

  function forgetBooking() {
    isBooked.current = false;
    setCodeSentTo(undefined);
    setVerifiedPhone(undefined);
    setPreferredId(undefined);
    setAttempt((n) => n + 1);
    setError(undefined);
  }

  // Next.js keeps this page alive after it is left. The receipt must not come
  // back later: the appointment may have been cancelled by then.
  useEffect(
    () => () => {
      if (!isBooked.current) return;
      forgetBooking();
      previousStep.current = "service";
      setStep("service");
    },
    [],
  );

  /** The browser animates its own back gesture, so that one skips this. */
  function showStep(next: Step) {
    const direction: Direction =
      steps.indexOf(next) < steps.indexOf(step) ? "back" : "forward";
    startTransition(() => {
      addTransitionType(direction);
      setStep(next);
    });
  }

  function goTo(next: Step) {
    setError(undefined);
    showStep(next);
    historyDepth.current += 1;
    window.history.pushState(
      { bookingStep: next, bookingDepth: historyDepth.current },
      "",
    );
  }

  function finish() {
    setError(undefined);
    isBooked.current = true;
    showStep("done");
  }

  /** Null for `wantedId` means "fark etmez". */
  function chooseService(
    id: string,
    wantedId: string | null | undefined = preferredId,
  ) {
    const able = staffFor(id);
    setServiceId(id);
    setStartsAt(undefined);
    // With a single person, or one already picked, there is nothing to choose.
    const known =
      able.length === 1
        ? able[0].id
        : wantedId === null
          ? null
          : able.find((s) => s.id === wantedId)?.id;
    setStaffId(known);
    goTo(known === undefined ? "staff" : "time");
  }

  function choosePreferred(id: string, time?: string) {
    // The services must show who was picked before they are scrolled to.
    flushSync(() => {
      setPreferredId(id);
      if (time) setDate(istanbulDate(new Date(time)));
    });
    showServices();
  }

  function showServices() {
    headingRef.current?.focus({ preventScroll: true });
    const calm = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    headingRef.current?.scrollIntoView?.({
      behavior: calm ? "auto" : "smooth",
    });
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

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (!serviceId || staffId === undefined || !startsAt || sending) return;
    // The form asks for the code first; the "new code" button has no event.
    const isCode = step === "code" && event !== undefined;
    const request = {
      salonSlug: slug,
      serviceId,
      staffId,
      startsAt,
      customerName: name,
      phone,
    };
    setSending(true);
    setError(undefined);
    try {
      const result = isCode
        ? await submitBookingCode(request, code)
        : await submitBooking(request);
      if (result.ok) {
        rememberBooking(slug, { serviceId, staffId });
        setStaffId(result.staffId);
        finish();
        return;
      }
      const { error } = result;
      if (isCode && !["invalid_phone", "wrong", "expired"].includes(error)) {
        setVerifiedPhone(phone);
        setCodeSentTo(undefined);
      }
      if (error === "slot_taken") {
        setStartsAt(undefined);
        setAttempt((n) => n + 1);
        goTo("time");
        setError(error);
        return;
      }
      // "wait" means a code sent a moment ago is still usable.
      if (!isCode && (error === "code_sent" || error === "wait")) {
        setVerifiedPhone(undefined);
        setCodeSentTo(phone);
        setCode("");
        if (step !== "code") goTo("code");
      }
      if (error !== "code_sent") setError(error);
    } catch {
      setError("failed");
    } finally {
      setSending(false);
    }
  }

  function startOver() {
    forgetBooking();
    showStep("service");
  }

  function saveToCalendar() {
    if (!service || !startsAt) return;
    const file = calendarFile({
      title: `${service.name}, ${salon.name}`,
      startsAt,
      durationMinutes: service.durationMinutes,
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([file], { type: "text/calendar;charset=utf-8" }),
    );
    link.download = "randevu.ics";
    link.click();
    // The browser may still be reading it right after the click.
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }

  const nextDay = nextOpenDay(date, today, salon);
  const canChangeStaff = staffFor(serviceId).length > 1;
  const time =
    startsAt &&
    `${formatDay(istanbulDate(new Date(startsAt)))}, ${formatClock(startsAt)}`;
  const slip = service && (
    <Slip
      done={step === "done"}
      summary={{
        title: `${service.name}, ${formatMoney(service.price)}`,
        detail: [
          step === "staff" || step === "time"
            ? `${service.durationMinutes} dakika`
            : time,
          step !== "staff" &&
            (staffId === null ? "çalışan fark etmez" : staffName),
        ]
          .filter(Boolean)
          .join(", "),
      }}
      rows={[
        {
          label: "Hizmet",
          value: service.name,
          detail: `${service.durationMinutes} dakika, ${formatMoney(service.price)}`,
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
        ...(time && (step === "details" || step === "code" || step === "done")
          ? [
              {
                label: "Zaman",
                value: time,
                emphasis: true,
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
      className="mb-4 scroll-mt-24 font-display text-2xl outline-none lg:mb-6 lg:scroll-mt-32 lg:text-4xl"
    >
      {text}
    </h2>
  );

  // On a computer the shop and the choices stay on the left.
  const aside = (
    <>
      {step === "service" ? (
        <Welcome
          name={salon.name}
          today={today}
          times={nextTimes}
          onStart={() => {
            setInvited((n) => n + 1);
            showServices();
          }}
          again={
            last &&
            lastService && {
              text: [lastService.name, lastPerson?.name]
                .filter(Boolean)
                .join(", "),
              onChoose: () => chooseService(lastService.id, last.staffId),
            }
          }
        />
      ) : (
        <Sign
          title={salon.name}
          morphName="salon-name"
          isSmall={step !== "done"}
        >
          {step === "done" && (
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mt-2 font-display text-2xl outline-none lg:mt-3 lg:text-3xl"
            >
              Randevunuz alındı
            </h2>
          )}
        </Sign>
      )}
      {step !== "service" && slip}
      <OpeningHours
        hours={salon.hours}
        className="mt-auto hidden max-w-md pt-12 lg:block"
      />
    </>
  );

  return (
    <Stage
      aside={aside}
      center={step === "done"}
      compact={step !== "service" && step !== "done"}
    >
      {step !== "done" && <Progress step={step} />}
      {step === "done" ? (
        <Scene>
          <span className="pop mb-6 flex size-16 items-center justify-center rounded-full bg-accent text-white lg:mb-8 lg:size-20">
            <Icon name="check" className="size-10" />
          </span>
          <p className="text-lg">
            {salon.name} sizi bekliyor. Bu ekranın görüntüsünü alıp
            saklayabilirsiniz.
          </p>
          <button
            type="button"
            onClick={saveToCalendar}
            className={`mt-6 ${primaryButton}`}
          >
            Takvime ekle
          </button>
          <button
            type="button"
            onClick={startOver}
            className={`mt-3 ${secondaryButton}`}
          >
            Yeni randevu al
          </button>
          <p className="mt-6 text-center">
            Gelemeyecek olursanız{" "}
            <Link
              href={`/${slug}/randevum`}
              transitionTypes={["forward"]}
              className="inline-flex min-h-12 items-center font-semibold text-accent underline underline-offset-4"
            >
              randevunuzu iptal edin
            </Link>
          </p>
        </Scene>
      ) : (
        <>
          {step === "service" && (
            <Scene>
              {heading(preferred ? "Şimdi hizmet seçin" : "Hizmet seçin")}
              {salon.services.length === 0 && (
                <p>Bu salon henüz hizmet eklemedi. Daha sonra tekrar bakın.</p>
              )}
              {preferred && (
                <div
                  key={`picked ${preferred.id}`}
                  className="slip arrive mb-2 flex items-center justify-between gap-4 px-6 py-4"
                >
                  <p className="min-w-0">
                    <span className="block text-sm opacity-85">Çalışan</span>
                    <strong className="block text-xl leading-snug break-words">
                      {preferred.name}
                    </strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreferredId(undefined)}
                    className="-mr-3 min-h-12 shrink-0 px-3 font-semibold text-accent underline-offset-4 hover:underline"
                  >
                    Seçimi kaldır
                  </button>
                </div>
              )}
              <ul
                key={`services ${preferredId} ${invited}`}
                className={
                  preferred || invited ? "ready" : "stagger [--wait:0.1s]"
                }
              >
                {(preferred
                  ? salon.services.filter((s) =>
                      preferred.serviceIds.includes(s.id),
                    )
                  : salon.services
                ).map((s, row) => (
                  <li key={s.id} style={{ "--row": row } as CSSProperties}>
                    <SlipMorph isSlip={s.id === serviceId}>
                      <button
                        type="button"
                        onClick={() => chooseService(s.id)}
                        className={`slide-on flex w-full items-center gap-4 border-b-2 py-4 text-left hover:border-accent hover:text-accent active:bg-accent-soft ${
                          preferred ? "border-accent" : "border-foreground"
                        }`}
                      >
                        <span className="min-w-0 flex-1">
                          <PriceRow
                            name={s.name}
                            detail={`${s.durationMinutes} dakika`}
                            amount={formatMoney(s.price)}
                          />
                        </span>
                        {preferred && <Chevron />}
                      </button>
                    </SlipMorph>
                  </li>
                ))}
              </ul>
              <Team
                salon={salon}
                today={today}
                times={nextTimes}
                chosenId={preferredId}
                onChoose={choosePreferred}
              />
              <OpeningHours hours={salon.hours} className="mt-14 lg:hidden" />
              <Contact
                salonName={salon.name}
                contact={salon.contact}
                className="mt-14"
              />
              <section className="mt-14 items-center gap-8 rounded-[28px] bg-accent-soft p-6 sm:flex lg:p-8">
                <div className="flex-1">
                  <h2 className="font-display text-2xl">Randevunuz var mı?</h2>
                  <p className="mt-1 text-lg text-pretty">
                    Cep numaranızla görebilir, isterseniz iptal edebilirsiniz.
                  </p>
                </div>
                <Link
                  href={`/${slug}/randevum`}
                  transitionTypes={["forward"]}
                  className="mt-5 flex min-h-14 shrink-0 items-center justify-center rounded-full bg-surface px-7 text-lg font-semibold text-accent ring-1 ring-accent hover:bg-accent hover:text-white sm:mt-0"
                >
                  Randevumu gör
                </Link>
              </section>
            </Scene>
          )}

          {step === "staff" && (
            <Scene>
              {heading("Çalışan seçin")}
              <ul className="sheet stagger">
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
                    <Chevron />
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
                      <Chevron />
                    </button>
                  </li>
                ))}
              </ul>
            </Scene>
          )}

          {step === "time" && (
            <Scene>
              {heading("Gün ve saat seçin")}
              {error && <ErrorNote>{errorText[error]}</ErrorNote>}
              <div className="xl:grid xl:grid-cols-[7fr_6fr] xl:items-start xl:gap-10">
                <DayPicker
                  today={today}
                  selected={date}
                  openWeekdays={salon.openWeekdays}
                  onSelect={(day) => {
                    setError(undefined);
                    setDate(day);
                  }}
                />
                <div>
                  <h3 className="mt-6 mb-3 text-lg font-semibold lg:mt-8 lg:text-xl xl:mt-0">
                    {formatDay(date)}
                  </h3>
                  <div aria-live="polite" className="min-h-80">
                    {!currentSlots && (
                      <p className="late text-muted">Boş saatlere bakılıyor…</p>
                    )}
                    {currentSlots?.times === null && (
                      <>
                        <p>
                          Saatler yüklenemedi. İnternet bağlantınızı kontrol
                          edin.
                        </p>
                        <button
                          type="button"
                          onClick={() => setAttempt((n) => n + 1)}
                          className="mt-3 min-h-12 rounded-full px-5 font-semibold text-accent ring-1 ring-accent"
                        >
                          Yeniden dene
                        </button>
                      </>
                    )}
                    {currentSlots?.times?.length === 0 && (
                      <>
                        <p>Bu günde boş saat yok. Başka bir gün seçin.</p>
                        {nextDay && (
                          <button
                            type="button"
                            onClick={() => setDate(nextDay)}
                            className="mt-3 min-h-12 rounded-full px-5 font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft"
                          >
                            {formatDay(nextDay)} gününe bak
                          </button>
                        )}
                      </>
                    )}
                    {currentSlots?.times &&
                      partsOfDay(currentSlots.times).map(({ name, times }) => (
                        <section key={name} className="arrive mb-6">
                          <h4 className="mb-2 text-muted">{name}</h4>
                          <ul className="stagger grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-3">
                            {times.map((time) => (
                              <li key={time}>
                                <button
                                  type="button"
                                  onClick={() => chooseTime(time)}
                                  className="min-h-13 w-full rounded-xl bg-surface text-lg font-semibold ring-1 ring-edge hover:ring-2 hover:ring-accent active:bg-accent-soft"
                                >
                                  {formatClock(time)}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </section>
                      ))}
                  </div>
                </div>
              </div>
            </Scene>
          )}

          {step === "details" && (
            <Scene>
              <form onSubmit={send} noValidate>
                {heading("Bilgilerinizi yazın")}
                <Field
                  label="Ad soyad"
                  value={name}
                  onChange={setName}
                  autoComplete="name"
                  error={
                    error === "invalid_name"
                      ? errorText.invalid_name
                      : undefined
                  }
                />
                <Field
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
                {phone !== verifiedPhone && (
                  <p className="mb-5 text-muted">
                    Numaranızı doğrulamak için SMS ile 6 haneli kod
                    göndereceğiz.
                  </p>
                )}
                {error &&
                  error !== "invalid_name" &&
                  error !== "invalid_phone" && (
                    <ErrorNote>{errorText[error]}</ErrorNote>
                  )}
                <button
                  type="submit"
                  disabled={sending}
                  className={`mt-2 ${primaryButton}`}
                >
                  {phone === verifiedPhone
                    ? sending
                      ? "Randevu alınıyor…"
                      : "Randevuyu al"
                    : sending
                      ? "Gönderiliyor…"
                      : "Kod gönder"}
                </button>
                <PrivacyNote salonName={salon.name} />
              </form>
            </Scene>
          )}

          {step === "code" && (
            <Scene>
              {heading("Numaranızı doğrulayın")}
              <CodeForm
                code={code}
                onCode={setCode}
                wrong={error === "wrong"}
                problem={error && errorText[error]}
                pending={sending}
                submitLabel="Randevuyu al"
                onSubmit={send}
                onNewCode={() => send()}
                onChangePhone={() => goTo("details")}
              >
                <strong className="whitespace-nowrap">
                  {formatPhone(normalizePhone(phone) ?? phone)}
                </strong>{" "}
                numarasına SMS ile gelen 6 haneli kodu yazın.
              </CodeForm>
            </Scene>
          )}
        </>
      )}
    </Stage>
  );
}

const stops: { label: string; steps: Step[] }[] = [
  { label: "Hizmet", steps: ["service"] },
  { label: "Çalışan", steps: ["staff"] },
  { label: "Saat", steps: ["time"] },
  { label: "Bilgiler", steps: ["details", "code"] },
];

/** How far the booking is. On a phone the bars say enough. */
function Progress({ step }: { step: Step }) {
  const current = stops.findIndex((stop) => stop.steps.includes(step));
  return (
    <ol
      aria-label="Adımlar"
      className={`mb-6 grid grid-cols-4 gap-2 lg:mb-12 lg:gap-3 ${step === "service" ? "max-lg:hidden" : ""}`}
    >
      {stops.map(({ label }, index) => (
        <li
          key={label}
          aria-current={index === current ? "step" : undefined}
          className={`relative border-t-4 border-line font-semibold transition-colors duration-300 lg:pt-3 ${
            index <= current ? "text-accent" : "text-muted"
          }`}
        >
          {/* Fills up from the left as the step is reached. */}
          <span
            className={`absolute inset-x-0 -top-1 h-1 origin-left bg-accent transition-transform duration-500 ease-out motion-reduce:transition-none ${
              index <= current ? "" : "scale-x-0"
            }`}
          />
          <span className="max-lg:sr-only">{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Chevron() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 10 16"
      className="h-4 w-2.5 shrink-0 fill-none stroke-accent stroke-2"
    >
      <path d="m2 2 6 6-6 6" />
    </svg>
  );
}

/** Splits the free times so a long day is quicker to scan. */
function partsOfDay(times: string[]) {
  const part = (time: string) => {
    const hour = Number(formatClock(time).slice(0, 2));
    return hour < 12 ? "Sabah" : hour < 17 ? "Öğleden sonra" : "Akşam";
  };
  return ["Sabah", "Öğleden sonra", "Akşam"]
    .map((name) => ({ name, times: times.filter((t) => part(t) === name) }))
    .filter(({ times }) => times.length > 0);
}

function firstOpenDay(today: string, salon: SalonPageData): string {
  for (let i = 0; i < 7; i++) {
    const day = addDays(today, i);
    if (salon.openWeekdays.includes(isoWeekday(day))) return day;
  }
  return today;
}

function nextOpenDay(date: string, today: string, salon: SalonPageData) {
  const last = addDays(today, MAX_DAYS_AHEAD);
  for (let day = addDays(date, 1); day <= last; day = addDays(day, 1)) {
    if (salon.openWeekdays.includes(isoWeekday(day))) return day;
  }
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
  const listRef = useRef<HTMLUListElement>(null);
  const isEverClosed = openWeekdays.length < 7;
  // The day may have been picked elsewhere and lie outside the strip.
  useEffect(() => {
    const list = listRef.current;
    const day = list?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!list || !day) return;
    const strip = list.getBoundingClientRect();
    const box = day.getBoundingClientRect();
    if (box.left >= strip.left && box.right <= strip.right) return;
    list.scrollLeft += box.left - strip.left - 20;
  }, [selected]);
  const days = Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) =>
    addDays(today, i),
  );
  // A finger swipes along a strip; a mouse gets the whole month at once.
  return (
    <div>
      <div
        aria-hidden
        className="mb-2 hidden grid-cols-7 gap-1.5 text-center text-muted lg:grid"
      >
        {weekDays.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <ul
        ref={listRef}
        className="strip -mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:grid lg:grid-cols-7 lg:gap-1.5 lg:overflow-visible lg:p-0"
      >
        {days.map((day, index) => {
          const isOpen = openWeekdays.includes(isoWeekday(day));
          const isSelected = day === selected;
          const isToday = day === today;
          const startsMonth = index === 0 || day.endsWith("-01");
          return (
            <li
              key={day}
              className="snap-start lg:first:[grid-column-start:var(--column)]"
              style={
                index === 0
                  ? ({ "--column": isoWeekday(day) } as CSSProperties)
                  : undefined
              }
            >
              <button
                type="button"
                disabled={!isOpen}
                aria-pressed={isSelected}
                aria-label={`${formatDay(day)}${isOpen ? "" : ", kapalı"}`}
                onClick={() => onSelect(day)}
                className={`flex min-h-20 w-16 flex-col items-center justify-center rounded-xl lg:min-h-14 lg:w-full ${
                  isSelected
                    ? "bg-accent text-white"
                    : isOpen
                      ? "bg-surface ring-1 ring-edge hover:ring-accent lg:bg-accent-soft lg:ring-0 lg:hover:ring-2"
                      : "text-muted lg:hatched"
                }`}
              >
                <span className="text-sm lg:hidden">
                  {isToday ? "Bugün" : weekdayName(day)}
                </span>
                <span className="text-xl leading-tight font-semibold">
                  {Number(day.slice(8))}
                </span>
                <span className="text-sm lg:hidden">
                  {isOpen ? monthName(day) : "Kapalı"}
                </span>
                {(isToday || startsMonth) && (
                  <span className="hidden text-xs leading-tight font-semibold lg:block">
                    {isToday ? "Bugün" : monthName(day)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {isEverClosed && (
        <p className="mt-4 hidden items-center gap-3 text-muted lg:flex">
          <span aria-hidden className="hatched size-6 shrink-0 rounded-md" />
          Salonun kapalı olduğu günler
        </p>
      )}
    </div>
  );
}
