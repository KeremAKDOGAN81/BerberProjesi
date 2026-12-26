"use client";

import { useRef, useState } from "react";
import Counter from "@/components/counter";
import { gsap, isCalm, useGSAP } from "./gsap";

// 42 at 300, 18 at 200 and 36 at 450 TL.
const lines = [
  { name: "Saç", visits: 42, income: 12_600 },
  { name: "Sakal", visits: 18, income: 3_600 },
  { name: "Saç + sakal", visits: 36, income: 16_200 },
];
const all = {
  name: "Hepsi",
  visits: lines.reduce((sum, line) => sum + line.visits, 0),
  income: lines.reduce((sum, line) => sum + line.income, 0),
};
const most = Math.max(...lines.map((line) => line.income));

/** The income page of the panel with a made-up month. */
export function IncomeSample() {
  const [chosen, setChosen] = useState(all);
  const barsRef = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      if (isCalm()) return;
      gsap.from("[data-bar]", {
        scaleX: 0,
        transformOrigin: "left",
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: barsRef.current, start: "top 97%" },
      });
    },
    { scope: barsRef },
  );

  return (
    <>
      <div
        role="group"
        aria-label="Hizmet"
        className="mt-8 flex flex-wrap gap-2 lg:mt-12"
      >
        {[all, ...lines].map((line) => (
          <button
            key={line.name}
            type="button"
            aria-pressed={line.name === chosen.name}
            onClick={() => setChosen(line)}
            className={`min-h-12 rounded-full px-5 font-semibold ring-1 ring-white ${
              line.name === chosen.name
                ? "bg-white text-accent"
                : "hover:bg-white/10"
            }`}
          >
            {line.name}
          </button>
        ))}
      </div>
      <p
        aria-live="polite"
        className="mt-8 font-display text-[min(19vw,15rem)] leading-none lg:mt-12"
      >
        <Counter
          value={chosen.income}
          locale="tr-TR"
          suffix=" TL"
          fontSize="1em"
          fontWeight={700}
          tabular={false}
          bounce={0.1}
          duration={0.8}
        />
      </p>
      <p className="mt-4 text-lg lg:mt-6 lg:text-2xl">
        {chosen.visits} randevudan, örnek bir ayda
      </p>
      <ul
        ref={barsRef}
        className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-3 lg:gap-10"
      >
        {lines.map((line) => {
          const isDim = chosen !== all && chosen !== line;
          return (
            <li
              key={line.name}
              className={`transition-opacity duration-300 ${isDim ? "opacity-60" : ""}`}
            >
              <span className="flex items-baseline justify-between gap-4 text-lg">
                <span className="font-bold">{line.name}</span>
                <span>{line.visits} randevu</span>
              </span>
              <span className="mt-2 block h-3 rounded-r-sm bg-white/20">
                <span
                  data-bar
                  className="block h-full rounded-r-sm bg-white"
                  style={{ width: `${(line.income / most) * 100}%` }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
