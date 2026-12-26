"use client";

import { useLenis } from "lenis/react";
import { useRef, useState } from "react";
import { BookingDemo } from "./booking-demo";
import { CalendarDemo } from "./calendar-demo";
import { gsap, isCalm, useGSAP } from "./gsap";
import { sampleStaff, type Trial } from "./sample-day";

/** Kept free between the new appointment and the edge of the screen. */
const MARGIN = 24;

/**
 * What the site does, in one view: the hour a customer taps on the left lands
 * in the owner's calendar on the right.
 */
export function TryIt() {
  const [trial, setTrial] = useState<Trial>();
  const [person, setPerson] = useState(sampleStaff[0]);
  const stageRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLSpanElement>(null);
  /** Where the pressed button was, measured from the stage. */
  const takeOff = useRef<DOMRect>(null);
  const lenis = useLenis();

  const within = (element: Element) => {
    const stage = stageRef.current!.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return new DOMRect(box.x - stage.x, box.y - stage.y, box.width, box.height);
  };

  useGSAP(
    () => {
      const chip = chipRef.current;
      const from = takeOff.current;
      if (!trial || !chip || !from) return;
      // The calendar has two shapes; only one of them is on this screen.
      const entry = [
        ...stageRef.current!.querySelectorAll<HTMLElement>("[data-highlight]"),
      ].find((element) => element.offsetParent);
      if (!entry) return;

      const below = entry.getBoundingClientRect().bottom + MARGIN;
      const isBelow = below > window.innerHeight;
      if (isCalm()) {
        if (isBelow) entry.scrollIntoView({ block: "center" });
        return;
      }
      if (isBelow) {
        const top = window.scrollY + below - window.innerHeight;
        if (lenis) lenis.scrollTo(top, { duration: 0.9 });
        else window.scrollTo({ top, behavior: "smooth" });
      }

      const to = within(entry);
      const [x, y] = [to.x - from.x, to.y - from.y];
      const rest = (whole: number, part: number) =>
        `${Math.max(0, whole - part)}px`;
      gsap.set(chip, {
        display: "flex",
        left: from.x,
        top: from.y,
        width: from.width,
        height: from.height,
      });
      gsap
        .timeline({ defaults: { ease: "power2.inOut" } })
        .set(entry, { visibility: "hidden" })
        .fromTo(chip, { scale: 0.9 }, { scale: 1.06, duration: 0.18 })
        .to(chip, { x, duration: 0.72 }, "fly")
        // Up a little first, as if it were tossed over.
        .to(
          chip,
          {
            keyframes: { y: [0, Math.min(0, y) - 56, y] },
            ease: "none",
            duration: 0.72,
          },
          "fly",
        )
        .to(chip, { scale: 1, duration: 0.2 }, "fly+=0.52")
        // It opens up into the appointment.
        .set(chip, { display: "none" })
        .set(entry, { visibility: "visible" })
        .fromTo(
          entry,
          {
            clipPath: `inset(0px ${rest(to.width, from.width)} ${rest(to.height, from.height)} 0px round 12px)`,
          },
          {
            clipPath: "inset(0px 0px 0px 0px round 12px)",
            duration: 0.35,
            ease: "power3.out",
            clearProps: "clipPath",
          },
        )
        .fromTo(
          entry,
          { boxShadow: "0 0 0 0px rgb(43 59 255 / 0.45)" },
          {
            boxShadow: "0 0 0 16px rgb(43 59 255 / 0)",
            duration: 0.8,
            ease: "power2.out",
            clearProps: "boxShadow",
          },
          "<0.1",
        );
    },
    { dependencies: [trial], scope: stageRef, revertOnUpdate: true },
  );

  return (
    <div
      ref={stageRef}
      className="relative grid gap-2 rounded-[28px] bg-canvas p-2 text-foreground lg:grid-cols-2 lg:gap-6 lg:p-6 xl:grid-cols-[25rem_1fr]"
    >
      <section className="flex flex-col rounded-[22px] bg-surface p-5 lg:p-7">
        <h2 className="mb-5 text-muted">Müşterinizin telefonu</h2>
        <BookingDemo
          onPerson={setPerson}
          onBook={(next, button) => {
            takeOff.current = within(button);
            setTrial(next);
          }}
          onReset={() => setTrial(undefined)}
        />
      </section>
      <section className="rounded-[22px] bg-surface p-5 lg:p-7">
        <h2 className="mb-5 text-muted">
          Sizin takviminiz, yarın
          <span className="xl:hidden">, {person.name}</span>
        </h2>
        <CalendarDemo trial={trial} personId={person.id} />
      </section>
      <p className="px-3 pt-1 pb-3 text-muted lg:col-span-full lg:p-0">
        Örnek bir öğleden sonra. Adlar gerçek değildir.
      </p>
      <span
        ref={chipRef}
        aria-hidden
        className="pointer-events-none absolute z-10 hidden items-center justify-center rounded-xl bg-accent text-lg font-semibold text-white ring-2 ring-white will-change-transform"
      >
        {trial?.time}
      </span>
    </div>
  );
}
