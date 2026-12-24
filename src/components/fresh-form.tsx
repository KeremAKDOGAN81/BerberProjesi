"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * Next.js keeps pages alive in the background, typed text included. This
 * starts the form over each time its page is opened by a link, while the
 * browser's back button still finds what was typed.
 */
export function FreshForm({ children }: { children: ReactNode }) {
  return <Fragment key={useRouter().bfcacheId}>{children}</Fragment>;
}
