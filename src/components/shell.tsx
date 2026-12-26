import { Suspense, type ReactNode } from "react";

/**
 * Pages for people who work here. A computer has a blue menu at the left. A
 * phone has a blue head on top and the same places at the bottom, near the
 * thumb.
 */
export function Shell({
  menu,
  head,
  tabs,
  children,
}: {
  menu: ReactNode;
  head: ReactNode;
  tabs: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col bg-canvas lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Only one of the two is there at a time. */}
      <header className="on-blue hidden bg-accent text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-8">
        <Suspense>{menu}</Suspense>
      </header>
      <header className="shell-head min-h-24 rounded-b-[28px] bg-accent px-5 text-white lg:hidden">
        <Suspense>{head}</Suspense>
      </header>
      <main className="mx-auto w-full max-w-lg min-w-0 flex-1 px-5 pt-6 pb-32 lg:max-w-none lg:px-10 lg:pt-10 lg:pb-16 xl:px-12">
        <div className="lg:mx-auto lg:max-w-7xl">{children}</div>
      </main>
      <Suspense>{tabs}</Suspense>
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

/** The same on a phone, with the account at the right. */
export function ShellHead({
  title,
  who,
  account,
}: {
  title: string;
  who: string;
  account: ReactNode;
}) {
  return (
    <div className="on-blue mx-auto flex min-h-24 max-w-lg items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <p className="font-display text-2xl leading-tight break-words">
          {title}
        </p>
        <p className="text-muted">{who}</p>
      </div>
      {account}
    </div>
  );
}

export function ShellTabs({ children }: { children: ReactNode }) {
  return (
    <nav
      aria-label="Panel"
      className="shell-tabs fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex max-w-lg px-2">{children}</div>
    </nav>
  );
}
