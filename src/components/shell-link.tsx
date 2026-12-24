"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

type Place = {
  href: string;
  icon: IconName;
  children: string;
  /** Pages below this one that have no place of their own. */
  within?: string[];
};

function useIsOpen({ href, within = [] }: Pick<Place, "href" | "within">) {
  const path = usePathname();
  return (
    path === href || within.some((p) => path === p || path.startsWith(`${p}/`))
  );
}

/** A place in the menu. The one that is open turns white. */
export function ShellLink({ icon, children, ...place }: Place) {
  return (
    <Link
      href={place.href}
      aria-current={useIsOpen(place) ? "page" : undefined}
      className={`group slide-on relative isolate ${shellItem} aria-[current]:text-accent`}
    >
      {/* Grows out of the edge of the screen when its page opens. */}
      <span className="absolute inset-0 -z-10 origin-left scale-x-75 rounded-2xl bg-white opacity-0 transition duration-300 ease-out group-aria-[current]:scale-x-100 group-aria-[current]:opacity-100 motion-reduce:transition-none" />
      <Icon name={icon} />
      {children}
    </Link>
  );
}

/** The same place at the bottom of a phone. */
export function ShellTab({ icon, children, ...place }: Place) {
  return (
    <Link
      href={place.href}
      aria-current={useIsOpen(place) ? "page" : undefined}
      className="group flex flex-1 flex-col items-center gap-1 rounded-xl pt-2 pb-2.5 text-sm font-semibold text-muted focus-visible:outline-offset-[-3px] aria-[current]:text-accent"
    >
      <span className="relative isolate flex h-9 w-16 items-center justify-center transition-colors duration-300 group-aria-[current]:text-white">
        <span className="absolute inset-0 -z-10 scale-x-40 rounded-full bg-accent opacity-0 transition duration-300 ease-out group-aria-[current]:scale-x-100 group-aria-[current]:opacity-100 motion-reduce:transition-none" />
        <Icon name={icon} />
      </span>
      {children}
    </Link>
  );
}

export const shellItem =
  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left text-lg font-semibold hover:bg-white/15";
/** The same row on white. */
export const drawerItem =
  "flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-lg font-semibold hover:bg-accent-soft [&>svg]:text-accent";
