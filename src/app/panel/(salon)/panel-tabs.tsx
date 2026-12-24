import Link from "next/link";
import { ViewTransition } from "react";

const tabs = [
  { href: "/panel", label: "Takvim" },
  { href: "/panel/gelir", label: "Gelir" },
  { href: "/panel/ayarlar", label: "Ayarlar" },
] as const;

/** The owner's three places, at the top of each. A computer has the menu. */
export function PanelTabs({
  current,
}: {
  current: (typeof tabs)[number]["href"];
}) {
  return (
    <ViewTransition name="panel-tabs" share="steady" default="none">
      <nav
        aria-label="Panel"
        className="-mx-5 -mt-4 mb-6 flex border-b border-line px-2 lg:hidden"
      >
        {tabs.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === current ? "page" : undefined}
            className="relative flex min-h-13 items-center px-3 text-lg font-semibold text-muted hover:text-accent aria-[current]:text-accent"
          >
            {label}
            {href === current && (
              // The same line on every tab, so it glides from one to the next.
              <ViewTransition name="panel-tab" share="glide" default="none">
                <span className="absolute inset-x-0 bottom-0 h-1 bg-accent" />
              </ViewTransition>
            )}
          </Link>
        ))}
      </nav>
    </ViewTransition>
  );
}
