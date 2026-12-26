"use client";

import {
  startTransition,
  useId,
  useState,
  ViewTransition,
  type ReactNode,
} from "react";

type SlipRow = {
  label: string;
  value: string;
  detail?: string;
  /** What the customer must remember; large on the receipt. */
  emphasis?: boolean;
  onChange?: () => void;
};

/** The service that was tapped turns into the slip, and back. */
export function SlipMorph({
  isSlip = true,
  children,
}: {
  isSlip?: boolean;
  children: ReactNode;
}) {
  return (
    <ViewTransition
      name={isSlip ? "slip" : undefined}
      share="morph-card"
      update="morph-card"
      enter="fade"
      exit="fade"
      default="none"
    >
      {children}
    </ViewTransition>
  );
}

/**
 * The appointment slip: fills in as choices are made, ends as the receipt.
 * With a summary it stays folded on a phone until someone wants to change it,
 * so the question being asked keeps the screen.
 */
export function Slip({
  rows,
  done,
  summary,
}: {
  rows: SlipRow[];
  done: boolean;
  summary?: { title: string; detail: string };
}) {
  const [isOpen, setIsOpen] = useState(false);
  const rowsId = useId();
  const folds = !done && summary !== undefined;
  return (
    <SlipMorph>
      <div
        className={`slip ${folds ? "mt-3 lg:mt-6" : "mt-6"} ${done ? "slip-done" : ""}`}
      >
        {folds && (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={rowsId}
            onClick={() => setIsOpen(!isOpen)}
            className="flex min-h-16 w-full items-center justify-between gap-4 rounded-[28px] px-6 py-3 text-left lg:hidden"
          >
            {isOpen ? (
              <span className="text-lg font-semibold">Seçtikleriniz</span>
            ) : (
              <span className="min-w-0">
                <span className="block text-lg leading-snug font-semibold break-words">
                  {summary.title}
                </span>
                <span className="block leading-snug opacity-85">
                  {summary.detail}
                </span>
              </span>
            )}
            <span className="shrink-0 font-semibold text-accent">
              {isOpen ? "Kapat" : "Değiştir"}
            </span>
          </button>
        )}
        <div
          id={rowsId}
          className={folds ? `fold ${isOpen ? "fold-open" : ""}` : undefined}
        >
          <dl className={`min-h-0 px-6 ${folds ? "lg:py-2" : "py-2"}`}>
            {rows.map((row) => (
              <div
                key={row.label}
                className={`slip-row flex items-center justify-between gap-4 border-b border-current/15 py-3 last:border-0 ${
                  folds ? "max-lg:first:border-t" : ""
                }`}
              >
                <div>
                  <dt className="text-sm opacity-85">{row.label}</dt>
                  <dd
                    className={
                      done && row.emphasis
                        ? "font-display text-4xl leading-tight text-balance"
                        : "text-lg leading-snug font-semibold"
                    }
                  >
                    {row.value}
                    {row.detail && (
                      <span className="block text-base font-normal opacity-85">
                        {row.detail}
                      </span>
                    )}
                  </dd>
                </div>
                {!done && row.onChange && (
                  <dd>
                    <button
                      type="button"
                      onClick={() => {
                        startTransition(() => setIsOpen(false));
                        row.onChange?.();
                      }}
                      aria-label={`${row.label} seçimini değiştir`}
                      className="-mr-3 min-h-12 px-3 font-semibold text-accent underline-offset-4 hover:underline"
                    >
                      Değiştir
                    </button>
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </div>
      </div>
    </SlipMorph>
  );
}
