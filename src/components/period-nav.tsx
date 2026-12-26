import Link from "next/link";
import type { ReactNode } from "react";
import { Chevron } from "./icons";
import type { Direction } from "./motion";

/** The day or month on show, with an arrow to the one before and after. */
export function PeriodNav({
  title,
  detail,
  unit,
  previous,
  next,
  children,
}: {
  title: string;
  detail?: string;
  unit: "gün" | "ay";
  previous: string;
  /** Left out when there is nothing later to show. */
  next?: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:justify-start"
    >
      <h2 className="font-display text-3xl leading-none text-balance lg:text-4xl">
        {title}
        {detail && (
          <span className="mt-1.5 block font-plain text-base leading-tight text-muted">
            {detail}
          </span>
        )}
      </h2>
      <div className="flex items-center gap-2">
        <Arrow href={previous} label={`Önceki ${unit}`} direction="back" />
        {next && (
          <Arrow href={next} label={`Sonraki ${unit}`} direction="forward" />
        )}
        {children}
      </div>
    </section>
  );
}

export const roundButton =
  "relative flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-accent ring-1 ring-line hover:ring-accent on-slab:bg-white/15 on-slab:text-white on-slab:ring-0 on-slab:hover:bg-white/25";

function Arrow({
  href,
  label,
  direction,
}: {
  href: string;
  label: string;
  direction: Direction;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      transitionTypes={[direction]}
      className={roundButton}
    >
      <Chevron className={direction === "back" ? "rotate-180" : ""} />
    </Link>
  );
}
