"use client";

import "lenis/dist/lenis.css";
import { ReactLenis, useLenis } from "lenis/react";
import type { ReactNode } from "react";
import { ScrollTrigger } from "./gsap";

/**
 * Softens the mouse wheel on this one long page. Fingers and visitors who want
 * less motion keep the scrolling of their own device.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{ autoRaf: true, anchors: true, stopInertiaOnNavigate: true }}
    >
      <InStep />
      {children}
    </ReactLenis>
  );
}

function InStep() {
  useLenis(() => ScrollTrigger.update());
  return null;
}
