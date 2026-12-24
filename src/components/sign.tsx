import { ViewTransition, type ReactNode } from "react";

/** The title of a page. Sits first inside `main`. */
export function Sign({
  title,
  morphName,
  children,
}: {
  title: string;
  /** Shared with the same title elsewhere, so one grows into the other. */
  morphName?: string;
  children?: ReactNode;
}) {
  return (
    <header>
      <ViewTransition name={morphName} share="morph-text" default="none">
        <h1 className="w-fit max-w-full font-display text-4xl leading-tight text-balance break-words">
          {title}
        </h1>
      </ViewTransition>
      {children}
    </header>
  );
}
