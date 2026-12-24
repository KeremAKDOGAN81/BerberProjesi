import type { ReactNode } from "react";

/** One group of settings that opens when tapped. */
export function Section({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-xl bg-surface ring-1 ring-line">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-lg font-semibold">{title}</span>
          <span className="text-muted">{detail}</span>
        </span>
        <span className="font-semibold text-accent group-open:hidden">Aç</span>
        <span className="hidden font-semibold text-accent group-open:inline">
          Kapat
        </span>
      </summary>
      <div className="border-t border-line px-4 pt-5 pb-4">{children}</div>
    </details>
  );
}
