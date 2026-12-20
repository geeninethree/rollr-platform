"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { readShortlist, SHORTLIST_CHANGED, SHORTLIST_MAX, toggleShortlist } from "@/lib/shortlist";
import { pressScale, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export function HeartButton({ handle, name, className }: { handle: string; name: string; className?: string }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(false);
  const [notice, setNotice] = useState("");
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
      aria-label={on ? `Remove ${name} from saved profiles` : `Add ${name} to saved profiles`}
      title={notice || undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const result = toggleShortlist(handle);
        setNotice(result === "full" ? `Saved profiles are full (${SHORTLIST_MAX})` : result === "unavailable" ? "Couldn’t save your changes" : "");
      }}
      whileTap={reduce ? undefined : { scale: pressScale }}
      className={cn("inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-paper", className)}
    >
      <motion.span key={String(on)} initial={reduce || !on ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={spring.press}>
        <Heart className={cn("h-5 w-5", on && "fill-grease text-grease")} />
      </motion.span>
      <span className="sr-only" role="status">{notice}</span>
    </motion.button>
  );
}
