"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { SettingsResult } from "@/lib/settings-result";

/** Saves as soon as it is flipped. */
export function SaveSwitch({
  isOn,
  label,
  detail,
  save,
}: {
  isOn: boolean;
  label: string;
  detail: string;
  save: (on: boolean) => Promise<SettingsResult>;
}) {
  const [shown, setShown] = useOptimistic(isOn);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function flip() {
    if (pending) return;
    startTransition(async () => {
      setShown(!isOn);
      setFailed(false);
      try {
        const result = await save(!isOn);
        if (!result.ok) setFailed(true);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        onClick={flip}
        className="sheet group mt-3 flex w-full items-center justify-between gap-4 px-4 py-4 text-left hover:bg-accent-soft"
      >
        <span>
          <span className="block text-lg font-semibold">{label}</span>
          <span className="text-muted">{detail}</span>
        </span>
        <span
          aria-hidden
          className="flex h-8 w-14 shrink-0 items-center rounded-full bg-edge p-1 transition-colors group-aria-checked:bg-accent"
        >
          <span className="size-6 rounded-full bg-white transition-transform group-aria-checked:translate-x-6 motion-reduce:transition-none" />
        </span>
      </button>
      {failed && (
        <p role="alert" className="mt-2 text-danger">
          Kaydedilemedi. Yeniden deneyin.
        </p>
      )}
    </>
  );
}
