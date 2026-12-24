import type { ReactNode } from "react";

/**
 * A page for one task. On a computer whose page this is fills a blue half that
 * stays in place, and the work happens beside it. A phone gets one column.
 */
export function Stage({
  aside,
  center,
  children,
}: {
  aside?: ReactNode;
  /** For short content: half way down the screen, on a computer. */
  center?: boolean;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-16 lg:grid lg:max-w-none lg:grid-cols-[5fr_7fr] lg:p-0">
      <div className="on-blue lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:bg-accent lg:p-12 lg:text-white xl:p-16">
        {aside}
      </div>
      <div
        className={`min-w-0 lg:px-12 lg:py-12 xl:px-16 xl:py-16 ${center ? "lg:flex lg:flex-col lg:justify-center" : ""}`}
      >
        <div className="lg:mx-auto lg:w-full lg:max-w-2xl">{children}</div>
      </div>
    </main>
  );
}
