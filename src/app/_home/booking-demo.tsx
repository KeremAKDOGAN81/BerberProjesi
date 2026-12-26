"use client";

import {
  addTransitionType,
  startTransition,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "@/components/icons";
import { Scene } from "@/components/motion";
import { PriceRow } from "@/components/price-row";
import { Slip } from "@/components/slip";
import {
  freeTimes,
  sampleServices,
  sampleStaff,
  type SamplePerson,
  type Trial,
} from "./sample-day";

const steps = ["service", "staff", "time", "done"] as const;
type Step = (typeof steps)[number];
const titles: Record<Step, string> = {
  service: "Hizmet seçin",
  staff: "Çalışan seçin",
  time: "Yarın için saat seçin",
  done: "Randevu alındı",
};

/** The booking itself, on a made-up salon. Nothing leaves the page. */
export function BookingDemo({
  onPerson,
  onBook,
  onReset,
}: {
  onPerson: (person: SamplePerson) => void;
  /** Also hands over the button that was pressed. */
  onBook: (trial: Trial, button: HTMLElement) => void;
  onReset: () => void;
}) {
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState(sampleServices[0]);
  const [person, setPerson] = useState(sampleStaff[0]);
  const [time, setTime] = useState<string>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);

  // The button that was pressed is gone, so take keyboard users along.
  useLayoutEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    headingRef.current?.focus({ preventScroll: true });
    // On a phone the start of the new step may lie above the screen.
    headingRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [step]);

  function goTo(next: Step) {
    startTransition(() => {
      addTransitionType(
        steps.indexOf(next) < steps.indexOf(step) ? "back" : "forward",
      );
      setStep(next);
    });
  }

  return (
    <div className="flex min-h-112 flex-col lg:min-h-120">
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="flex scroll-mt-6 items-center gap-3 font-display text-2xl outline-none"
      >
        {step === "done" && (
          <span className="pop flex size-9 items-center justify-center rounded-full bg-accent text-white">
            <Icon name="check" />
          </span>
        )}
        {titles[step]}
      </h3>
      {step !== "service" && (
        <Slip
          done={step === "done"}
          rows={[
            {
              label: "Hizmet",
              value: service.name,
              detail: `${service.minutes} dakika, ${service.amount}`,
              onChange: () => goTo("service"),
            },
            ...(step === "staff"
              ? []
              : [
                  {
                    label: "Çalışan",
                    value: person.name,
                    onChange: () => goTo("staff"),
                  },
                ]),
            ...(step === "done"
              ? [{ label: "Zaman", value: `Yarın ${time}`, emphasis: true }]
              : []),
          ]}
        />
      )}

      {step === "service" && (
        <Scene>
          <ul className="mt-2">
            {sampleServices.map((s) => (
              <li key={s.name}>
                <button
                  type="button"
                  onClick={() => {
                    setService(s);
                    goTo("staff");
                  }}
                  className="slide-on min-h-20 w-full border-b-2 border-foreground py-4 text-left hover:border-accent hover:text-accent active:bg-accent-soft"
                >
                  <PriceRow
                    name={s.name}
                    detail={`${s.minutes} dakika`}
                    amount={s.amount}
                  />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-muted">
            Dokunup deneyin. Seçtiğiniz saat takvime düşer.
          </p>
        </Scene>
      )}
      {step === "staff" && (
        <Scene>
          <ul className="sheet mt-6">
            {sampleStaff.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPerson(s);
                    onPerson(s);
                    goTo("time");
                  }}
                  className="min-h-16 w-full px-5 text-left text-lg font-semibold hover:bg-accent-soft active:bg-accent-soft"
                >
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        </Scene>
      )}
      {step === "time" && (
        <Scene>
          <ul className="mt-6 grid grid-cols-3 gap-3">
            {freeTimes(person.id, service.minutes).map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={(event) => {
                    // Not a transition: the hour takes off right away.
                    setTime(t);
                    setStep("done");
                    onBook({ service, person, time: t }, event.currentTarget);
                  }}
                  className="min-h-13 w-full rounded-xl bg-surface text-lg font-semibold ring-1 ring-edge hover:ring-2 hover:ring-accent active:bg-accent-soft"
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-muted">
            Dolu saatler müşteriye hiç gösterilmez.
          </p>
        </Scene>
      )}
      {step === "done" && (
        <div className="arrive mt-auto pt-5">
          <p>
            Gerçek salonda müşteri bir de adını ve SMS ile gelen kodu yazar.
          </p>
          <button
            type="button"
            onClick={() => {
              onReset();
              goTo("service");
            }}
            className="mt-4 min-h-12 w-full rounded-full px-6 font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft"
          >
            Baştan dene
          </button>
        </div>
      )}
    </div>
  );
}
