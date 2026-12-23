/**
 * ROLLR motion tokens — documented in DESIGN.md §Motion.
 * Short transitions for transform, opacity and image masks.
 */
import type { Transition } from "motion/react";

export const spring = {
  magnetic: { stiffness: 350, damping: 30 },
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

export const editorial = {
  reveal: { duration: 0.42, ease: ease.outExpo },
  scrubIntent: 110,
  scrubSwap: 0.12,
  reelLength: 12,
  coverReturn: 0.18,
  heroSwap: 0.22,
  curtain: { duration: 0.56, ease: ease.outExpo },
  swap: { duration: 0.32, ease: ease.outExpo },
  stagger: 0.055,
  open: "inset(0% 0% 0% 0%)",
} as const;
