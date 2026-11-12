/**
 * ROLLR motion tokens — documented in DESIGN.md §Motion.
 * Apple-like: critically-damped springs (no bouncy overshoot), short
 * durations, opacity + small translate/scale only (transform/opacity = 60fps).
 */
import type { Transition } from "motion/react";

export const spring = {
  /** Default UI spring: chips, highlights, cards settling. */
  snappy: { type: "spring", stiffness: 380, damping: 32, mass: 1 } as Transition,
  /** Sheets, dialogs, larger surfaces. */
  sheet: { type: "spring", stiffness: 320, damping: 34, mass: 1 } as Transition,
  /** Press feedback. */
  press: { type: "spring", stiffness: 400, damping: 30, mass: 0.8 } as Transition,
} as const;

export const duration = {
  fast: 0.2,
  base: 0.3,
  slow: 0.45,
} as const;

export const ease = {
  /** Apple "ease-out" used across apple.com reveals. */
  out: [0.25, 0.1, 0.25, 1] as const,
  /** iOS sheet curve. */
  sheet: [0.32, 0.72, 0, 1] as const,
  outExpo: [0.16, 1, 0.3, 1] as const,
};

export const pressScale = 0.97;

/** Scroll reveal: gentle fade-up with blur-to-sharp. */
export const reveal = {
  hidden: { opacity: 0, y: 16, filter: "blur(6px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: duration.slow, ease: ease.out },
} as const;
