"use client";

import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { spring } from "@/lib/motion";

export function Magnetic({ children }: { children: ReactNode }) {
  const bounds = useRef<DOMRect | null>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const offsetX = useSpring(x, spring.magnetic);
  const offsetY = useSpring(y, spring.magnetic);

  return (
    <span
      className="group relative isolate inline-grid"
      onPointerEnter={(event) => {
        if (reduce || event.pointerType !== "mouse" || !matchMedia("(pointer: fine)").matches) return;
        bounds.current = event.currentTarget.getBoundingClientRect();
      }}
      onPointerMove={(event) => {
        const rect = bounds.current;
        if (!rect) return;
        x.set(((event.clientX - rect.left) / rect.width - 0.5) * 10);
        y.set(((event.clientY - rect.top) / rect.height - 0.5) * 8);
      }}
      onPointerLeave={() => {
        bounds.current = null;
        x.set(0);
        y.set(0);
      }}
    >
      <motion.span
        aria-hidden
        className="magnetic-surface pointer-events-none absolute inset-0 -z-10 rounded-md bg-primary"
        style={reduce ? undefined : { x: offsetX, y: offsetY }}
      />
      {children}
    </span>
  );
}
