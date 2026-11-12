"use client";

import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

/** Counts up from 0 when scrolled into view. Writes textContent directly (no re-renders). */
export function Counter({
  to,
  decimals = 0,
  suffix = "",
  className,
}: {
  to: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = (v: number) => `${v.toFixed(decimals)}${suffix}`;
    if (reduce || !inView) {
      el.textContent = fmt(reduce ? to : 0);
      return;
    }
    const c = animate(0, to, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = fmt(v)),
    });
    return () => c.stop();
  }, [inView, to, decimals, suffix, reduce]);
  return <span ref={ref} className={className}>{`${(reduce ? to : 0).toFixed(decimals)}${suffix}`}</span>;
}
