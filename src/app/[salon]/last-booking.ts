import { useMemo, useSyncExternalStore } from "react";

/** What this device booked last in a salon. Nothing about the person. */
export type LastBooking = {
  serviceId: string;
  /** Null means "fark etmez". */
  staffId: string | null;
};

const keyOf = (slug: string) => `last-booking:${slug}`;

export function rememberBooking(
  slug: string,
  { serviceId, staffId }: LastBooking,
) {
  try {
    localStorage.setItem(keyOf(slug), JSON.stringify({ serviceId, staffId }));
  } catch {
    // Some browsers refuse to store anything. Then there is no shortcut.
  }
}

function read(slug: string) {
  try {
    return localStorage.getItem(keyOf(slug));
  } catch {
    return null;
  }
}

/** Null on the server and for anyone who has not booked here before. */
export function useLastBooking(slug: string): LastBooking | null {
  const stored = useSyncExternalStore(
    noChanges,
    () => read(slug),
    () => null,
  );
  return useMemo(() => {
    try {
      const { serviceId, staffId } = JSON.parse(stored ?? "{}");
      if (typeof serviceId !== "string") return null;
      return {
        serviceId,
        staffId: typeof staffId === "string" ? staffId : null,
      };
    } catch {
      return null;
    }
  }, [stored]);
}

// Read again on every render, which is often enough.
const noChanges = () => () => {};
