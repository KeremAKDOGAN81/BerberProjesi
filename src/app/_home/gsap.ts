"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Once for the whole page.
gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Whether this visitor asked their device for less motion. */
export const isCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger, useGSAP };
