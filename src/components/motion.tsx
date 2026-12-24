import { Suspense, ViewTransition, type ReactNode } from "react";

/** Which way a change moves; the styles for each are in globals.css. */
export type Direction = "forward" | "back";

const byDirection = {
  forward: "slide-forward",
  back: "slide-back",
  default: "fade",
};

/**
 * Content that leaves and arrives as one piece: a page, a step, a day. Give it
 * a new key when its content stands for something else.
 */
export function Scene({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ViewTransition enter={byDirection} exit={byDirection} default="none">
      <div className={className}>{children}</div>
    </ViewTransition>
  );
}

/** Shows that something is on its way, then lets it in gently. */
export function Loading({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="late mt-8 text-muted">Yükleniyor…</p>}>
      <ViewTransition enter="fade" default="none">
        <div>{children}</div>
      </ViewTransition>
    </Suspense>
  );
}
