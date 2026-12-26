import Link from "next/link";
import type { ReactNode } from "react";
import { Chevron, Icon } from "./icons";

/**
 * What a page of the panel is about. A phone shows it on blue, as one piece
 * with the head above; on a computer it is the first line of the page.
 */
export function PanelHead({
  title,
  back,
  action,
  children,
}: {
  title: string;
  /** The page this one belongs to. */
  back?: { href: string; label: string };
  /** The one thing to start from here. */
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="slab lg:flex lg:flex-wrap lg:items-end lg:justify-between lg:gap-x-8 lg:gap-y-5">
      <div className="min-w-0 lg:flex-1">
        {back && (
          <Link
            href={back.href}
            transitionTypes={["back"]}
            className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-accent underline-offset-4 hover:underline on-slab:text-white"
          >
            <Chevron className="rotate-180" />
            {back.label}
          </Link>
        )}
        <h1 className="w-fit max-w-full font-display text-3xl leading-tight text-balance break-words lg:text-4xl">
          {title}
        </h1>
        {children}
      </div>
      {action}
    </header>
  );
}

/** Leads to a form that adds something to the list on this page. */
export function AddLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <Link
      href={href}
      transitionTypes={["forward"]}
      className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent pr-7 pl-5 text-lg font-semibold text-white hover:bg-accent-strong lg:mt-0 on-slab:bg-white on-slab:text-accent"
    >
      <Icon name="plus" className="size-5" />
      {children}
    </Link>
  );
}
