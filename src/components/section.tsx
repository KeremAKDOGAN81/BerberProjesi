import type { ReactNode } from "react";

/** One group of settings that opens when tapped. */
export function Section({
  title,
  detail,
  openLabel = "Aç",
  closeLabel = "Kapat",
  children,
}: {
  title: string;
  detail: ReactNode;
  openLabel?: string;
  closeLabel?: string;
  children: ReactNode;
}) {
  return (
    <details className="unfold group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 hover:bg-accent-soft lg:px-7 lg:py-5 focus-visible:outline-3 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-lg font-semibold">{title}</span>
          <span className="text-muted">{detail}</span>
        </span>
        <span className="font-semibold text-accent group-open:hidden">
          {openLabel}
        </span>
        <span className="hidden font-semibold text-accent group-open:inline">
          {closeLabel}
        </span>
      </summary>
      <div className="px-4 pt-2 pb-4 lg:max-w-xl lg:px-7 lg:pb-8">
        {children}
      </div>
    </details>
  );
}
