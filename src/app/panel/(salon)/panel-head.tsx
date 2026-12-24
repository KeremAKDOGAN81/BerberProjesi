"use client";

import { useEffect, ViewTransition } from "react";
import { Sign } from "@/components/sign";
import { signOut } from "../actions";
import { PanelTabs } from "./panel-tabs";

type Props = { salonName: string; who: string; isOwner: boolean };

let last: Props | undefined;

/** Whose calendar this is, and the way out. */
export function PanelHead({ salonName, who, isOwner }: Props) {
  useEffect(() => {
    last = { salonName, who, isOwner };
  }, [salonName, who, isOwner]);
  return (
    <>
      {isOwner && <PanelTabs current="/panel" />}
      <ViewTransition name="panel-head" share="steady" default="none">
        {/* On a computer the menu shows whose panel this is. */}
        <div className="lg:[&_h1]:sr-only">
          <Sign title={salonName}>
            <div className="flex min-h-12 items-center justify-between gap-4 lg:hidden">
              <p className="min-w-0 text-muted">{who}</p>
              <SignOutButton />
            </div>
          </Sign>
        </div>
      </ViewTransition>
    </>
  );
}

/** While the calendar loads: the same head as last time, so nothing jumps. */
export function LastPanelHead() {
  return last ? <PanelHead {...last} /> : <Sign title="Salon paneli" />;
}

export function SignOutButton() {
  return (
    <form
      action={signOut}
      onSubmit={() => {
        // The next person on this phone may be someone else.
        last = undefined;
      }}
    >
      <button
        type="submit"
        className="-mr-3 min-h-12 px-3 font-semibold whitespace-nowrap text-accent underline-offset-4 hover:underline"
      >
        Çıkış yap
      </button>
    </form>
  );
}
