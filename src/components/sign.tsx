import { ViewTransition, type ReactNode } from "react";

/** The title of a page. Sits first inside `main`. */
export function Sign({
  title,
  morphName,
  isSmall,
  children,
}: {
  title: string;
  /** Shared with the same title elsewhere, so one grows into the other. */
  morphName?: string;
  /** On a phone, where something else is the subject by now. */
  isSmall?: boolean;
  children?: ReactNode;
}) {
  return (
    <header>
      <ViewTransition name={morphName} share="morph-text" default="none">
        <h1
          className={`w-fit max-w-full font-display leading-tight text-balance break-words ${isSmall ? "text-xl" : "text-4xl"}`}
        >
          {title}
        </h1>
      </ViewTransition>
      {children}
    </header>
  );
}
