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
      <header className="shell-head relative z-10 min-h-20 rounded-b-[28px] bg-accent px-5 text-white lg:hidden">
        <Suspense>{head}</Suspense>
      </header>
      {/* The blue of a page's head runs to both edges and no further. */}
      <main className="min-w-0 flex-1 overflow-x-clip lg:px-10 lg:py-10 xl:px-12">
        <div className="mx-auto max-w-lg px-5 pt-6 pb-32 lg:max-w-7xl lg:p-0">
          {children}
        </div>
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
    <div className="on-blue mx-auto flex min-h-20 max-w-lg items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-lg leading-snug font-bold break-words">{title}</p>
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
