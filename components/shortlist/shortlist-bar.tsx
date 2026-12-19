"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart } from "lucide-react";
import { encodeShortlist, readShortlist, SHORTLIST_CHANGED, SHORTLIST_MAX, type Shortlist } from "@/lib/shortlist";
import { spring } from "@/lib/motion";

/** Floating bar once something is hearted: count + "Share with family". */
export function ShortlistBar() {
  const reduce = useReducedMotion();
  const [s, setS] = useState<Shortlist>({ handles: [] });
  useEffect(() => {
    const sync = () => setS(readShortlist());
    sync();
    window.addEventListener(SHORTLIST_CHANGED, sync);
    return () => window.removeEventListener(SHORTLIST_CHANGED, sync);
  }, []);
  const href = `/s/${encodeShortlist(s.handles, s.date)}`;
  return (
    <AnimatePresence>
      {s.handles.length > 0 && (
        <motion.div
          initial={reduce ? false : { y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? undefined : { y: 80, opacity: 0 }}
          transition={spring.sheet}
          className="shortlist-bar fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-3 rounded-xl border border-input bg-background px-4 py-3 lg:bottom-6"
        >
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
            <Heart className="h-4 w-4 fill-grease text-grease" />
            Shortlist {s.handles.length}/{SHORTLIST_MAX}
          </span>
          <a href={href} className="flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground motion-safe:active:scale-[0.97]">
            Share with family
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
