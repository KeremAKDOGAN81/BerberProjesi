"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "@/components/icons";
import { roundButton } from "@/components/period-nav";

/** Jumps to any day: the whole button opens the browser's own calendar. */
export function DateJump({ date, person }: { date: string; person?: string }) {
  const router = useRouter();
  return (
    <span
      className={`${roundButton} has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-current`}
    >
      <Icon name="calendar" />
      <input
        type="date"
        aria-label="Tarihe git"
        title="Tarihe git"
        // A new key resets the field when the day changes some other way.
        key={date}
        defaultValue={date}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker();
          } catch {
            // Already open, or a browser that opens it by itself.
          }
        }}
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
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </span>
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
