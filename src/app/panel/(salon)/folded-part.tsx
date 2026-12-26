import type { ReactNode } from "react";

/** A part of the day that waits behind one line on a phone. */
export function FoldedPart({
  title,
  detail,
  startsOpen = false,
  children,
}: {
  title: string;
  /** What most people open it for. */
  detail?: string;
  startsOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      className="sheet unfold group/part mb-3"
      open={startsOpen || undefined}
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 [&::-webkit-details-marker]:hidden">
        <h3 className="font-semibold">
          {title}
          {detail && (
            <span className="ml-2 font-normal text-muted">{detail}</span>
          )}
        </h3>
        <span className="font-semibold text-accent group-open/part:hidden">
          Göster
        </span>
        <span className="hidden font-semibold text-accent group-open/part:inline">
          Gizle
        </span>
      </summary>
      {children}
    </details>
  );
}
