"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { readShortlist, SHORTLIST_CHANGED, SHORTLIST_MAX, toggleShortlist } from "@/lib/shortlist";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function HeartButton({ handle, name, className }: { handle: string; name: string; className?: string }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readShortlist().handles.includes(handle));
    sync();
    window.addEventListener(SHORTLIST_CHANGED, sync);
    return () => window.removeEventListener(SHORTLIST_CHANGED, sync);
  }, [handle]);
  return (
    <motion.button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from shortlist` : `Add ${name} to shortlist`}
      title={full ? `Shortlist is full (${SHORTLIST_MAX})` : undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFull(!toggleShortlist(handle));
      }}
      whileTap={reduce ? undefined : { scale: 0.85 }}
      className={cn("inline-flex h-10 w-10 items-center justify-center bg-black/45 text-paper", className)}
    >
      <motion.span key={String(on)} initial={reduce || !on ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={spring.press}>
        <Heart className={cn("h-5 w-5", on && "fill-grease text-grease")} />
      </motion.span>
    </motion.button>
  );
}
