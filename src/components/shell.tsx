import type { ReactNode } from "react";

/**
 * Pages for people who work here. On a computer a blue menu stays at the left;
 * a phone has tabs in the page instead.
 */
export function Shell({
  menu,
  children,
}: {
  menu: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[17rem_1fr]">
      <div className="on-blue hidden bg-accent text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-8">
        {menu}
      </div>
      <main className="mx-auto w-full max-w-lg min-w-0 flex-1 px-5 pt-8 pb-16 lg:max-w-none lg:bg-canvas lg:px-10 lg:pt-10 xl:px-12">
        <div className="lg:mx-auto lg:max-w-7xl">{children}</div>
      </main>
    </div>
  );
}

/** Whose panel this is, at the top of the menu. */
export function ShellTitle({ title, who }: { title: string; who?: string }) {
  return (
    <div className="mb-8 px-4">
      <p className="font-display text-3xl leading-none text-balance break-words">
        {title}
      </p>
      {who && <p className="mt-3 text-muted">{who}</p>}
    </div>
  );
}
