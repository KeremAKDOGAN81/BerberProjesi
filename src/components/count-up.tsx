"use client";

import { useLayoutEffect, useRef } from "react";
import { formatMoney } from "@/lib/format";

const DURATION = 700;

/** An amount that runs up to its value. The server sends the real one. */
export function CountUp({ amount }: { amount: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const isCalm = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!element || isCalm || amount === 0) return;
    let frame = 0;
    let start: number | undefined;
    const step = (time: number) => {
      start ??= time;
      const passed = Math.min((time - start) / DURATION, 1);
      const share = 1 - (1 - passed) ** 3;
      element.textContent = formatMoney(
        passed < 1 ? Math.round(amount * share) : amount,
      );
      if (passed < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      element.textContent = formatMoney(amount);
    };
  }, [amount]);
  return <span ref={ref}>{formatMoney(amount)}</span>;
}
