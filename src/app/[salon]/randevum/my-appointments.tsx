"use client";

import Link from "next/link";
import {
  addTransitionType,
  startTransition,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { CodeForm, codeErrorText } from "@/components/code-form";
import { ErrorNote, Field, primaryButton } from "@/components/form";
import { Scene } from "@/components/motion";
import { PrivacyNote } from "@/components/privacy";
import { formatClock, formatDay, formatMoney, formatPhone } from "@/lib/format";
import { istanbulDate } from "@/lib/istanbul-time";
import type { MyAppointment } from "@/lib/my-appointments";
import { normalizePhone } from "@/lib/phone";
import { confirmList, requestList, submitCancel } from "./actions";

const errorText = {
  ...codeErrorText,
  /** The verification ran out while the list was open. */
  signed_out: "Güvenliğiniz için numaranızı yeniden doğrulayın.",
  changed: "Bu randevu artık iptal edilemiyor. Liste yenilendi.",
  invalid_request: "İşlem yapılamadı. Sayfayı yenileyip yeniden deneyin.",
  failed: "Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.",
};
type Problem = keyof typeof errorText;
type Step = "phone" | "code" | "list";
const steps: Step[] = ["phone", "code", "list"];

export function MyAppointments({
  slug,
  salonName,
  canBook,
}: {
  slug: string;
  salonName: string;
  canBook: boolean;
}) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [appointments, setAppointments] = useState<MyAppointment[]>([]);
  const [confirmingId, setConfirmingId] = useState<string>();
  const [cancelled, setCancelled] = useState<MyAppointment>();
  const [error, setError] = useState<Problem>();
  const [pending, setPending] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);

  // Each step replaces the last one, so take keyboard and reader users along.
  useLayoutEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    // The code goes straight into its field.
    if (step !== "code") headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  function show(next: Step) {
    startTransition(() => {
      addTransitionType(
        steps.indexOf(next) < steps.indexOf(step) ? "back" : "forward",
      );
      setStep(next);
    });
  }

  function showList(list: MyAppointment[]) {
    setAppointments(list);
    setConfirmingId(undefined);
    setCancelled(undefined);
    show("list");
  }

  async function run(work: () => Promise<void>) {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      await work();
    } catch {
      setError("failed");
    } finally {
      setPending(false);
    }
  }

  const askForCode = (event?: FormEvent) => {
    event?.preventDefault();
    return run(async () => {
      const result = await requestList(slug, phone);
      if (result.ok) return showList(result.appointments);
      // "wait" means a code sent a moment ago is still usable.
      if (result.error === "code_sent" || result.error === "wait") {
        setCode("");
        if (step !== "code") show("code");
      }
      if (result.error !== "code_sent") setError(result.error);
    });
  };

  const submitCode = (event: FormEvent) => {
    event.preventDefault();
    return run(async () => {
      const result = await confirmList(slug, phone, code);
      if (result.ok) showList(result.appointments);
      else setError(result.error);
    });
  };

  const cancel = (appointment: MyAppointment) =>
    run(async () => {
      setCancelled(undefined);
      const result = await submitCancel(slug, phone, appointment.id);
      if (!result.ok && result.error === "expired") {
        show("phone");
        return setError("signed_out");
      }
      if (result.ok || result.error === "changed") {
        setAppointments(result.appointments);
        setConfirmingId(undefined);
        // The button that was pressed is gone now.
        headingRef.current?.focus({ preventScroll: true });
      }
      if (result.ok) setCancelled(appointment);
      else setError(result.error);
    });

  const heading = (text: string) => (
    <h2
      ref={headingRef}
      tabIndex={-1}
      className="mb-4 font-display text-2xl outline-none lg:text-4xl"
    >
      {text}
    </h2>
  );
  const prettyPhone = (
    <strong className="whitespace-nowrap">
      {formatPhone(normalizePhone(phone) ?? phone)}
    </strong>
  );

  return (
    <>
      {step === "phone" && (
        <Scene>
          <form onSubmit={askForCode} noValidate>
            {heading("Randevunuzu görün")}
            <p className="mb-6 text-lg">
              Randevuyu alırken yazdığınız numarayı girin. SMS ile 6 haneli kod
              göndereceğiz.
            </p>
            <Field
              label="Cep numarası"
              type="tel"
              autoComplete="tel"
              placeholder="05XX XXX XX XX"
              value={phone}
              onChange={setPhone}
              error={error === "invalid_phone" ? errorText[error] : undefined}
            />
            {error && error !== "invalid_phone" && (
              <ErrorNote>{errorText[error]}</ErrorNote>
            )}
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? "Gönderiliyor…" : "Kod gönder"}
            </button>
            <PrivacyNote salonName={salonName} />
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
            pending={pending}
            submitLabel="Randevumu göster"
            onSubmit={submitCode}
            onNewCode={() => askForCode()}
            onChangePhone={() => {
              setError(undefined);
              show("phone");
            }}
          >
            {prettyPhone} numarasıyla bu salonda yaklaşan bir randevu varsa SMS
            ile 6 haneli kod gönderildi.
          </CodeForm>
        </Scene>
      )}

      {step === "list" && (
        <Scene>
          {heading(appointments.length > 1 ? "Randevularınız" : "Randevunuz")}
          <div role="status">
            {cancelled && (
              <p className="arrive mb-5 rounded-xl bg-surface px-4 py-3 ring-1 ring-edge">
                <strong>Randevunuz iptal edildi:</strong>{" "}
                {when(cancelled.startsAt)}, {cancelled.serviceName}
              </p>
            )}
          </div>
          {error && <ErrorNote>{errorText[error]}</ErrorNote>}
          {appointments.length === 0 && (
            <p className="text-lg">
              {prettyPhone} numarasıyla bu salonda yaklaşan randevu yok.
            </p>
          )}
          <ul className="stagger grid gap-4">
            {appointments.map((appointment) => (
              <li key={appointment.id} className="slip p-6 lg:p-8">
                <Details appointment={appointment} />
                {confirmingId === appointment.id ? (
                  <div className="arrive mt-5 border-t border-accent/20 pt-5">
                    <p className="mb-3">
                      Randevu iptal edilsin mi? Bu saat başkalarına açılır.
                    </p>
                    <div className="grid grid-cols-2 gap-3 lg:max-w-md">
                      <button
                        type="button"
                        autoFocus
                        disabled={pending}
                        onClick={() => setConfirmingId(undefined)}
                        className="min-h-13 rounded-full bg-surface px-4 font-semibold text-accent hover:ring-1 hover:ring-accent disabled:opacity-60"
                      >
                        Vazgeç
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => cancel(appointment)}
                        className="min-h-13 rounded-full bg-danger px-4 font-semibold text-white disabled:opacity-60"
                      >
                        {pending ? "Bekleyin…" : "Evet, iptal et"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setError(undefined);
                      setConfirmingId(appointment.id);
                    }}
                    aria-label={`${when(appointment.startsAt)} randevusunu iptal et`}
                    className="mt-5 min-h-13 w-full rounded-full bg-surface px-8 font-semibold text-danger hover:ring-1 hover:ring-danger disabled:opacity-60 lg:w-fit"
                  >
                    İptal et
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canBook && appointments.length === 0 && (
            <Link
              href={`/${slug}`}
              transitionTypes={["back"]}
              className={`mt-6 flex items-center justify-center ${primaryButton}`}
            >
              Yeni randevu al
            </Link>
          )}
        </Scene>
      )}
    </>
  );
}

const when = (startsAt: string) =>
  `${formatDay(istanbulDate(new Date(startsAt)))}, ${formatClock(startsAt)}`;

/** "Bugün", "Yarın" or "3 gün sonra" */
function daysAway(day: string): string {
  const days = Math.round(
    (Date.parse(day) - Date.parse(istanbulDate(new Date()))) / 86_400_000,
  );
  return days < 1 ? "Bugün" : days === 1 ? "Yarın" : `${days} gün sonra`;
}

/** The hour is what a customer has to remember, so it stands largest. */
function Details({ appointment }: { appointment: MyAppointment }) {
  const day = istanbulDate(new Date(appointment.startsAt));
  return (
    <div className="sm:flex sm:items-end sm:justify-between sm:gap-8">
      <div>
        <p className="text-lg">
          <strong>{formatDay(day)}</strong>
          <span className="ml-3 text-muted">{daysAway(day)}</span>
        </p>
        <p className="font-display text-6xl leading-none lg:mt-1 lg:text-7xl">
          {formatClock(appointment.startsAt)}
        </p>
      </div>
      <div className="mt-4 min-w-0 sm:mt-0 sm:text-right">
        <p className="text-lg font-semibold break-words">
          {appointment.serviceName}, {appointment.staffName}
        </p>
        <p className="text-muted">
          {appointment.durationMinutes} dakika, {formatMoney(appointment.price)}
        </p>
      </div>
    </div>
  );
}
