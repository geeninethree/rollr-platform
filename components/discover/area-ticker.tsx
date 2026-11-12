"use client";

import { useReducedMotion } from "motion/react";

const AREAS = [
  "Colaba", "Fort", "Worli", "Lower Parel", "Dadar", "Bandra", "Khar",
  "Santacruz", "Juhu", "Andheri", "Powai", "BKC", "Goregaon", "Malad",
  "Borivali", "Chembur", "Ghatkopar", "Thane", "Vashi", "Navi Mumbai",
];

/** Area ticker. Static wrapped list when reduced motion is on. */
export function AreaTicker() {
  const reduce = useReducedMotion();
  const row = (
    <ul className="flex shrink-0 items-center">
      {AREAS.map((a) => (
        <li
          key={a}
          className="flex items-center whitespace-nowrap px-4 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/55"
        >
          {a}
          <span className="ml-8 text-primary">●</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="border-y border-border py-3" aria-label="Areas we cover">
      {reduce ? (
        <p className="page-shell font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/55">
          {AREAS.join(" · ")}
        </p>
      ) : (
        <div className="flex overflow-hidden">
          <div className="animate-ticker flex w-max will-change-transform">
            {row}
            <div aria-hidden>{row}</div>
          </div>
        </div>
      )}
    </div>
  );
}
