"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Jumps to any day. */
export function DateJump({ date, person }: { date: string; person?: string }) {
  const router = useRouter();
  return (
    <input
      type="date"
      aria-label="Tarihe git"
      // A new key resets the field when the day changes some other way.
      key={date}
      defaultValue={date}
      onChange={(event) => {
        const day = event.target.value;
        // While a year is being typed the value passes through years like 0002.
        if (day < "2020-01-01" || day === date) return;
        const query = new URLSearchParams({ gun: day });
        if (person) query.set("kisi", person);
        router.push(`/panel?${query}`, {
          transitionTypes: [day > date ? "forward" : "back"],
        });
      }}
      className="min-h-12 min-w-40 flex-1 rounded-full bg-white px-5 text-center font-semibold ring-1 ring-line hover:ring-accent"
    />
  );
}

/** Brings in new bookings while the page stays open on the counter. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}
