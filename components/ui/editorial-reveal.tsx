"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { editorial, spring } from "@/lib/motion";

export function EditorialReveal({ children, className, delay = 0, curtain = false, mount = false }: {
  children: ReactNode;
  className?: string;
  delay?: number;
  curtain?: boolean;
  mount?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.15, initial: mount });
  const timing = curtain ? editorial.curtain : editorial.reveal;
  const resting = curtain ? { clipPath: "none" } : { opacity: 1, y: 0 };
  const entrance = curtain
    ? {
        clipPath: ["inset(0% 0% 32% 0%)", editorial.open],
        transitionEnd: { clipPath: "none" },
      }
    : { opacity: [0.72, 1], y: [30, 0] };

  // Render the resting state until triggered. A skipped observer or a fast
  // scroll can never leave the content concealed.
  return (
    <motion.div
      ref={ref}
      className={className}
      data-editorial-reveal=""
      data-editorial-mount={mount ? (curtain ? "curtain" : "rise") : undefined}
      style={mount ? {
        "--editorial-delay": `${delay}s`,
        "--editorial-duration": `${timing.duration}s`,
      } as CSSProperties : undefined}
      initial={false}
      animate={!mount && !reduce && inView ? entrance : resting}
      transition={reduce ? { duration: 0 } : curtain ? { ...timing, delay } : {
        y: { ...spring.snappy, delay },
        opacity: { duration: editorial.reveal.duration, ease: editorial.reveal.ease, delay },
      }}
    >
      {children}
    </motion.div>
  );
}
