import type { ReactNode } from "react";

/**
 * One column on a phone. On a computer the title stays on the left while the
 * work happens on the right.
 */
export function Split({
  aside,
  children,
}: {
  aside: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-16">
      <div className="lg:sticky lg:top-14">{aside}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
