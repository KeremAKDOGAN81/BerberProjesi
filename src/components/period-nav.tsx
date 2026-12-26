import Link from "next/link";
import type { ReactNode } from "react";
import type { Direction } from "@/components/motion";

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
      className="rounded-[28px] bg-surface p-4 ring-1 ring-line lg:flex lg:flex-wrap lg:items-center lg:gap-x-6 lg:gap-y-3 lg:rounded-none lg:bg-transparent lg:p-0 lg:ring-0"
    >
      <div className="grid grid-cols-[3rem_1fr_3rem] items-center gap-2 lg:flex">
        <Arrow href={previous} label={`Önceki ${unit}`} direction="back" />
        <h2 className="text-center font-display text-2xl leading-tight text-balance lg:order-first lg:mr-4 lg:text-left lg:text-4xl">
          {title}
          {detail && (
            <span className="block font-plain text-base text-muted">
              {detail}
            </span>
          )}
        </h2>
        {next && (
          <Arrow href={next} label={`Sonraki ${unit}`} direction="forward" />
        )}
      </div>
      {children}
    </section>
  );
}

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
      className="flex size-12 items-center justify-center rounded-full bg-white ring-1 ring-line hover:ring-accent"
    >
      <svg
        aria-hidden
        viewBox="0 0 10 16"
        className={`h-4 w-2.5 fill-none stroke-accent stroke-2 ${direction === "back" ? "rotate-180" : ""}`}
      >
        <path d="m2 2 6 6-6 6" />
      </svg>
    </Link>
  );
}
