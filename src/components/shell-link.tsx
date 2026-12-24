"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

/** A place in the menu. The one that is open turns white. */
export function ShellLink({
  href,
  icon,
  children,
  within = [],
}: {
  href: string;
  icon: IconName;
  children: string;
  /** Pages below this one that have no place of their own in the menu. */
  within?: string[];
}) {
  const path = usePathname();
  const isOpen =
    path === href || within.some((p) => path === p || path.startsWith(`${p}/`));
  return (
    <Link
      href={href}
      aria-current={isOpen ? "page" : undefined}
      className={`${shellItem} aria-[current]:bg-white aria-[current]:text-accent`}
    >
      <Icon name={icon} />
      {children}
    </Link>
  );
}

export const shellItem =
  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left text-lg font-semibold hover:bg-white/15";
