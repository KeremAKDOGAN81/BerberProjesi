"use client";

import { useRef, type ReactNode } from "react";
import { Initials } from "./icons";

/** On a phone: who is signed in, and what belongs to them, one tap away. */
export function AccountMenu({
  name,
  role,
  children,
}: {
  name: string;
  role: string;
  /** Links and the way out. */
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="shrink-0 rounded-full ring-2 ring-white/40"
      >
        <span className="sr-only">Hesap: {name}</span>
        <Initials name={name} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Hesap"
        className="drawer fixed inset-x-0 top-auto bottom-0 m-0 mx-auto w-full max-w-lg rounded-t-[28px] bg-surface p-5 pb-8 text-foreground lg:hidden"
        onClick={(event) => {
          // The dark area around it counts as the dialog itself.
          const isOutside = event.target === dialog.current;
          const isLink = (event.target as Element).closest("a");
          if (isOutside || isLink) close();
        }}
        // Pages stay alive in the background; the next person starts afresh.
        onSubmit={close}
      >
        <div className="mb-4 flex items-center gap-4 border-b border-line px-1 pb-5">
          <Initials name={name} />
          <div className="min-w-0">
            <p className="text-xl font-bold break-words">{name}</p>
            <p className="text-muted">{role}</p>
          </div>
        </div>
        <div className="stagger space-y-1 [--wait:0.08s]">{children}</div>
        <button
          type="button"
          onClick={close}
          className="mt-4 min-h-14 w-full rounded-full bg-accent-soft px-6 text-lg font-semibold text-accent"
        >
          Kapat
        </button>
      </dialog>
    </>
  );
}
