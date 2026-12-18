"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { addDays, isoDay } from "@/lib/busy-dates";
import { cn } from "@/lib/utils";

/** Tap days you're booked. Big targets, weeks start Monday, ~6 weeks ahead. */
export function BusyCalendar({
  value,
  onChange,
  weeks = 6,
  start,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  weeks?: number;
  start?: Date;
}) {
  const reduce = useReducedMotion();
  const days = useMemo(() => {
    const today = start ?? new Date();
    const monday = addDays(today, -((today.getDay() + 6) % 7));
    return Array.from({ length: weeks * 7 }, (_, i) => addDays(monday, i));
  }, [weeks, start]);
  const todayKey = isoDay(start ?? new Date());
  const set = new Set(value);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 pb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="text-center">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const k = isoDay(d);
          const past = k < todayKey;
          const busy = set.has(k);
          const first = d.getDate() === 1;
          return (
            <motion.button
              key={k}
              type="button"
              disabled={past}
              aria-pressed={busy}
              aria-label={`${d.toDateString()}${busy ? ", booked" : ""}`}
              whileTap={reduce || past ? undefined : { scale: 0.92 }}
              onClick={() => {
                const next = new Set(set);
                if (busy) next.delete(k);
                else next.add(k);
                onChange(Array.from(next).sort());
              }}
              className={cn(
                "relative flex aspect-square min-h-11 min-w-0 flex-col items-center justify-center rounded-md border font-mono text-sm font-bold transition-colors duration-200",
                past && "border-transparent text-foreground/20",
                !past && !busy && "border-border hover:border-foreground/50",
                busy && "border-grease bg-secondary text-paper"
              )}
            >
              {first && <span className="text-[8px] font-normal uppercase opacity-70">{d.toLocaleDateString("en-IN", { month: "short" })}</span>}
              <span className={cn(busy && "line-through decoration-grease decoration-2")}>{d.getDate()}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
