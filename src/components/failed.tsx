"use client";

import type { ReactNode } from "react";

/** What a page says when it could not be shown. */
export function Failed({
  children,
  retry,
  isPanel = false,
}: {
  children: ReactNode;
  retry: () => void;
  /** Inside the panel text is smaller than on a page of its own. */
  isPanel?: boolean;
}) {
  return (
    <>
      <p
        role="alert"
        className={isPanel ? "mt-6 text-lg" : "text-lg lg:text-2xl"}
      >
        {children}
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 min-h-14 w-full rounded-full bg-accent px-8 text-lg font-semibold text-white hover:bg-accent-strong lg:w-fit"
      >
        Yeniden dene
      </button>
    </>
  );
}
