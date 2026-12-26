"use client";

import { useRef, useState, type ReactNode } from "react";
import { gsap, isCalm, ScrollTrigger, useGSAP } from "./gsap";

const steps = [
  {
    title: "İki kişi aynı anda dokunur",
    text: "İlk gelen alır. Öbürüne saatin dolduğu söylenir, o da başka saat seçer. Aynı koltuğa iki randevu yazılmaz.",
  },
  {
    title: "Akşamdan hatırlatılır",
    text: "Randevudan bir gün önce, akşam 18.00 ile 20.00 arasında müşteriye SMS gider. İçinde iptal bağlantısı da vardır.",
  },
  {
    title: "Gelemeyen kendisi iptal eder",
    text: "Sizi aramasına gerek kalmaz. Saat hemen yeniden boşa çıkar, size de haber gelir.",
  },
  {
    title: "Arayanı siz yazarsınız",
    text: "Telefonla arayan olursa takvimde boş saate dokunur, randevuyu kendiniz eklersiniz.",
  },
];

/** One hour of one chair and all that can happen to it. */
export function ChairStory() {
  const ref = useRef<HTMLOListElement>(null);
  /** What the page is at. Before anything moves, the last scene shows. */
  const [active, setActive] = useState(0);
  /** The furthest step a phone has shown; its scenes stay as they ended. */
  const [reached, setReached] = useState(steps.length);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-step]");
      const media = gsap.matchMedia();
      media.add("(width >= 64rem)", () => {
        if (!isCalm()) setActive(-1);
        items.forEach((trigger, index) =>
          ScrollTrigger.create({
            trigger,
            start: index === 0 ? "top 75%" : "top 55%",
            end: "bottom 55%",
            onEnter: () => setActive(index),
            onEnterBack: () => setActive(index),
          }),
        );
      });
      media.add(
        "(width < 64rem) and (prefers-reduced-motion: no-preference)",
        () => {
          setReached(-1);
          items.forEach((item, index) =>
            ScrollTrigger.create({
              trigger: item.querySelector("[data-scene]"),
              start: "top 65%",
              onEnter: () => setReached((n) => Math.max(n, index)),
            }),
          );
        },
      );
    },
    { scope: ref },
  );

  return (
    <div className="gap-16 lg:grid lg:grid-cols-[5fr_7fr] xl:gap-24">
      <ol ref={ref} className="grid gap-16 lg:gap-0">
        {steps.map(({ title, text }, index) => (
          <li
            key={title}
            data-step
            className="lg:flex lg:min-h-[52vh] lg:flex-col lg:justify-center"
          >
            <h3
              className={`font-display text-3xl leading-tight text-balance transition-colors duration-300 lg:text-4xl ${
                index === active ? "" : "lg:text-muted"
              }`}
            >
              {title}
            </h3>
            <p className="mt-3 max-w-md text-lg text-muted text-pretty lg:text-xl">
              {text}
            </p>
            <div data-scene className="mt-6 lg:hidden">
              <Chair step={reached >= index ? index : index - 1} isPart />
            </div>
          </li>
        ))}
      </ol>
      <div className="hidden lg:block">
        <div className="sticky top-[14vh]">
          <Chair step={active} />
        </div>
      </div>
    </div>
  );
}

type Slot = { name: string; service: string } | null;

/** Who has the hour after each step; -1 is before the first. */
const subject: Record<number, Slot> = {
  0: { name: "Müşteri K", service: "Saç" },
  1: { name: "Müşteri K", service: "Saç" },
  2: null,
  3: { name: "Müşteri M", service: "Sakal" },
};

const messages: Record<number, { from: string; text: ReactNode }> = {
  0: {
    from: "Müşteri L’nin ekranı",
    text: "Bu saat artık alınamıyor. Başka bir saat seçin.",
  },
  1: {
    from: "Müşteri K’ye SMS",
    text: (
      <>
        Örnek Berber: Yarın (12 Ocak) saat 14:30 randevunuz var. Gelemezseniz
        iptal edin: <span className="text-accent underline">bağlantı</span>
      </>
    ),
  },
  2: {
    from: "Size SMS",
    text: "Randevu iptal edildi: 12 Ocak Salı 14:30, Saç, Müşteri K",
  },
  3: {
    from: "Sizin ekranınız",
    text: "Randevu ekle: Müşteri M, Sakal, 12 Ocak Salı 14:30",
  },
};

/** The calendar around that hour, and what someone reads at that moment. */
function Chair({
  step,
  isPart,
}: {
  step: number;
  /** On a phone each step shows only the hours it is about. */
  isPart?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(step);

  useGSAP(
    () => {
      const isStart = step === 0 && previous.current < 0;
      const isNew = step !== previous.current;
      previous.current = step;
      if (!isNew || isCalm()) return;
      const [first] = gsap.utils.toArray<HTMLElement>("[data-first]");
      const [second] = gsap.utils.toArray<HTMLElement>("[data-second]");
      const [message] = gsap.utils.toArray<HTMLElement>("[data-message]");
      if (!isStart) {
        gsap.fromTo(
          [first, message].filter(Boolean),
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            stagger: 0.15,
            ease: "power3.out",
          },
        );
        return;
      }
      // Both want 14:30. One gets it and the other moves on to 15:30.
      const up =
        first.getBoundingClientRect().top - second.getBoundingClientRect().top;
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .fromTo(
          first,
          { x: 90, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.45 },
        )
        .fromTo(
          second,
          { x: 160, y: up, opacity: 0 },
          { x: 30, y: up, opacity: 1, duration: 0.45 },
          0.12,
        )
        .to(second, { x: 0, y: 0, duration: 0.6, ease: "back.out(1.3)" }, 0.75)
        .fromTo(
          message,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.4 },
          0.6,
        );
    },
    { dependencies: [step], scope: ref },
  );

  const now = subject[step] ?? null;
  const message = messages[step];
  const isFirst = step <= 0;
  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-[28px] bg-canvas p-4 sm:p-6 lg:p-8 xl:p-10"
    >
      <ol className="grid gap-2 lg:gap-3">
        {!isPart && (
          <Hour time="14:00" slot={{ name: "Müşteri J", service: "Saç" }} />
        )}
        <Hour
          key={now?.name ?? `empty ${step < 0}`}
          time="14:30"
          slot={now}
          isSubject
          data-first
        />
        {!isPart && (
          <Hour time="15:00" slot={{ name: "Müşteri N", service: "Sakal" }} />
        )}
        {(!isPart || isFirst) && (
          <Hour
            key={`second ${step < 0}`}
            time="15:30"
            slot={step < 0 ? null : { name: "Müşteri L", service: "Saç" }}
            data-second
          />
        )}
      </ol>
      <div className="mt-4 min-h-32 lg:mt-6">
        {message && (
          <figure
            key={step}
            data-message
            className="ml-auto w-fit max-w-md rounded-3xl rounded-br-md bg-surface px-5 py-4 ring-1 ring-line"
          >
            <figcaption className="text-sm font-semibold text-muted">
              {message.from}
            </figcaption>
            <p className="mt-1 text-lg leading-snug text-pretty">
              {message.text}
            </p>
          </figure>
        )}
      </div>
    </div>
  );
}

function Hour({
  time,
  slot,
  isSubject,
  ...marks
}: {
  time: string;
  slot: Slot;
  isSubject?: boolean;
  "data-first"?: boolean;
  "data-second"?: boolean;
}) {
  return (
    <li className="flex items-stretch gap-3 lg:gap-5">
      <span
        className={`w-13 shrink-0 pt-3 lg:w-18 lg:text-xl ${isSubject ? "font-bold" : "text-muted"}`}
      >
        {time}
      </span>
      {/* The free hour stays visible under whatever lands on it. */}
      <span className="grid min-h-16 flex-1 rounded-2xl bg-surface/60 ring-1 ring-line lg:min-h-20">
        {slot ? (
          <span
            {...marks}
            className={`flex flex-col justify-center rounded-2xl px-4 lg:px-6 ${
              isSubject
                ? "relative z-10 bg-accent text-white"
                : "bg-accent-soft ring-1 ring-line"
            }`}
          >
            <strong className="leading-tight lg:text-xl">{slot.name}</strong>
            <span className={isSubject ? "" : "text-muted"}>
              {slot.service}
            </span>
          </span>
        ) : (
          <span
            {...marks}
            className="flex items-center px-4 font-semibold text-accent lg:px-6"
          >
            Boş
          </span>
        )}
      </span>
    </li>
  );
}
