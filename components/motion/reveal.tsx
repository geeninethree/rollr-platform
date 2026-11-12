"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { reveal } from "@/lib/motion";

/** Scroll-linked reveal: fade-up 16px + blur-to-sharp, once, when 20% visible. */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }
  return (
    <Comp
      className={className}
      initial={reveal.hidden}
      whileInView={reveal.shown}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ ...reveal.transition, delay }}
    >
      {children}
    </Comp>
  );
}
