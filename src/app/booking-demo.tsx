"use client";

import {
  addTransitionType,
  startTransition,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { secondaryButton } from "@/components/form";
import { Scene } from "@/components/motion";
import { PriceRow } from "@/components/price-row";
import { Slip } from "@/components/slip";

const services = [
  { name: "Saç", detail: "30 dakika", amount: "300 TL" },
  { name: "Sakal", detail: "30 dakika", amount: "200 TL" },
  { name: "Saç + sakal", detail: "60 dakika", amount: "450 TL" },
];
const team = ["Usta Bir", "Usta İki"];
const times = ["10:30", "11:00", "14:30", "15:00", "16:30", "18:00"];

const steps = ["service", "staff", "time", "done"] as const;
type Step = (typeof steps)[number];
const titles: Record<Step, string> = {
  service: "Hizmet seçin",
  staff: "Çalışan seçin",
  time: "Yarın için saat seçin",
  done: "Randevu alındı",
};

/** The booking itself, on a made-up salon. Nothing leaves the page. */
export function BookingDemo() {
  const [step, setStep] = useState<Step>("service");
  const [service, setService] = useState(services[0]);
  const [person, setPerson] = useState(team[0]);
  const [time, setTime] = useState(times[0]);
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
    <div className="flex min-h-108 lg:min-h-120 flex-col">
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-6 font-display text-2xl outline-none"
      >
        {titles[step]}
      </h3>
      {step !== "service" && (
        <Slip
          done={step === "done"}
          rows={[
            {
              label: "Hizmet",
              value: service.name,
              detail: `${service.detail}, ${service.amount}`,
              onChange: () => goTo("service"),
            },
            ...(step === "staff"
              ? []
              : [
                  {
                    label: "Çalışan",
                    value: person,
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
            {services.map((s) => (
              <li key={s.name} className="border-b-2 border-foreground">
                <button
                  type="button"
                  onClick={() => {
                    setService(s);
                    goTo("staff");
                  }}
                  className="min-h-20 w-full py-4 text-left hover:bg-accent-soft"
                >
                  <PriceRow {...s} />
                </button>
              </li>
            ))}
          </ul>
        </Scene>
      )}
      {step === "staff" && (
        <Scene>
          <ul className="sheet mt-6">
            {team.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => {
                    setPerson(name);
                    goTo("time");
                  }}
                  className="min-h-16 w-full px-5 text-left text-lg font-semibold hover:bg-accent-soft"
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </Scene>
      )}
      {step === "time" && (
        <Scene>
          <ul className="mt-6 grid grid-cols-3 gap-3">
            {times.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => {
                    setTime(t);
                    goTo("done");
                  }}
                  className="min-h-13 w-full rounded-xl bg-surface text-lg font-semibold ring-1 ring-edge hover:ring-2 hover:ring-accent active:bg-accent-soft"
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </Scene>
      )}
      {step === "done" && (
        <Scene>
          <p className="mt-5 text-lg">
            Gerçek salonda müşteri bir de adını ve SMS ile gelen kodu yazar.
            Randevu aynı anda sizin takviminizde görünür.
          </p>
          <button
            type="button"
            onClick={() => goTo("service")}
            className={`mt-5 ${secondaryButton}`}
          >
            Baştan dene
          </button>
        </Scene>
      )}
    </div>
  );
}
