import type { ReactNode } from "react";

/**
 * A page for one task. Whose page this is stands on blue: across the top of a
 * phone, and on a computer over a half that stays in place beside the work.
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
    <main className="flex-1 lg:grid lg:grid-cols-[5fr_7fr]">
      <div className="on-blue rounded-b-[28px] bg-accent px-5 pt-7 pb-8 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:rounded-none lg:p-12 xl:p-16">
        <div className="mx-auto max-w-lg lg:contents">{aside}</div>
      </div>
      <div
        className={`mx-auto w-full max-w-lg min-w-0 px-5 pt-8 pb-16 lg:max-w-none lg:px-12 lg:py-12 xl:px-16 xl:py-16 ${center ? "lg:flex lg:flex-col lg:justify-center" : ""}`}
      >
        <div className="lg:mx-auto lg:w-full lg:max-w-2xl">{children}</div>
      </div>
    </main>
  );
}
