"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DEFAULT_SPLIT, splitInWords, splitIsValid, type SplitPart } from "@/lib/payment-split";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Creator edits the suggested split; the client sees it in plain words. */
export function PaymentSplitEditor({
  total,
  value,
  onSave,
}: {
  total: number;
  value?: SplitPart[] | null;
  onSave?: (parts: SplitPart[]) => Promise<void> | void;
}) {
  const reduce = useReducedMotion();
  const [parts, setParts] = useState<SplitPart[]>(value?.length ? value : DEFAULT_SPLIT);
  const [saved, setSaved] = useState(false);
  const sum = parts.reduce((a, p) => a + p.percent, 0);
  const valid = splitIsValid(parts);

  return (
    <div className="border border-border p-5">
      <p className="text-overline text-primary">Payment split</p>
      <div className="mt-4 flex h-10 w-full gap-1" aria-hidden>
        {parts.map((p, i) => (
          <motion.div
            key={i}
            layout={!reduce}
            transition={spring.snappy}
            style={{ flexGrow: Math.max(p.percent, 1) }}
            className={cn("flex items-center justify-center font-mono text-base", i === parts.length - 1 ? "bg-primary text-primary-foreground" : "bg-foreground/10")}
          >
            {p.percent}%
          </motion.div>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {parts.map((p, i) => (
          <label key={i} className="block">
            <span className="font-mono editorial-meta uppercase tracking-wider text-foreground/55">{p.label}</span>
            <div className="mt-1 flex items-center border-b border-border focus-within:border-primary">
              <input
                inputMode="numeric"
                value={p.percent}
                onChange={(e) => {
                  const n = Math.max(0, Math.min(100, Number(e.target.value.replace(/\D/g, "")) || 0));
                  setParts(parts.map((x, j) => (j === i ? { ...x, percent: n } : x)));
                  setSaved(false);
                }}
                className="h-11 w-full bg-transparent text-xl font-bold outline-none"
                aria-label={`${p.label} percent`}
              />
              <span className="text-foreground/50">%</span>
            </div>
            <span className="text-[12px] text-foreground/55">{p.when}</span>
          </label>
        ))}
      </div>
      <p className={cn("mt-4 text-[15px]", valid ? "text-foreground" : "text-grease")} aria-live="polite">
        {valid ? splitInWords(total, parts) : `Parts add up to ${sum}%. Make it 100%.`}
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={!valid}
          onClick={async () => {
            await onSave?.(parts);
            setSaved(true);
          }}
          className="h-10 bg-primary px-4 text-base font-bold text-primary-foreground disabled:opacity-40 active:scale-[0.97]"
        >
          {saved ? "Saved" : "Save split"}
        </button>
        <button type="button" onClick={() => setParts(DEFAULT_SPLIT)} className="h-10 px-3 text-base text-foreground/60">
          Reset to 30/40/30
        </button>
      </div>
    </div>
  );
}
