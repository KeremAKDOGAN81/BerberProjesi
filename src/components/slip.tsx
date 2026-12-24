import { ViewTransition, type ReactNode } from "react";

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

/** The appointment slip: fills in as choices are made, ends as the receipt. */
export function Slip({ rows, done }: { rows: SlipRow[]; done: boolean }) {
  return (
    <SlipMorph>
      <dl className={`slip mt-6 px-6 py-2 ${done ? "slip-done" : ""}`}>
        {rows.map((row) => (
          <div
            key={row.label}
            className="slip-row flex items-center justify-between gap-4 border-b border-current/15 py-3 last:border-0"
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
                  onClick={row.onChange}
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
    </SlipMorph>
  );
}
