"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { editorial } from "@/lib/motion";

function FrameLayer({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  const reduce = useReducedMotion();

  return (
    <motion.div
      className="col-start-1 row-start-1 min-w-0"
      data-editorial-frame=""
      inert={!present}
      aria-hidden={!present || undefined}
      style={{ zIndex: present ? 1 : 0 }}
      initial={reduce ? false : { opacity: 0.35, scale: 1.025, clipPath: "inset(0% 0% 28% 0%)" }}
      animate={{ opacity: 1, scale: 1, clipPath: editorial.open }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.99 }}
      transition={reduce ? { duration: 0 } : editorial.swap}
    >
      {children}
    </motion.div>
  );
}

export function EditorialFrameSwap({ frameKey, children }: { frameKey: string; children: ReactNode }) {
  return (
    <div className="relative isolate grid min-w-0 overflow-hidden rounded-xl">
      <AnimatePresence initial={false}>
        <FrameLayer key={frameKey}>{children}</FrameLayer>
      </AnimatePresence>
    </div>
  );
}
