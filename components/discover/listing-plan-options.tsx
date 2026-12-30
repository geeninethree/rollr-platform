"use client";

import { useId, useState } from "react";
import { LAUNCH_FREE, LISTING_PLAN_OPTIONS, PLAN_COPY } from "@/lib/plans";

export function ListingPlanOptions({ className }: { className?: string }) {
  const id = useId();
  const [selected, setSelected] = useState<"monthly" | "yearly">("monthly");

  if (LAUNCH_FREE) return null;

  return (
    <fieldset className={className} aria-describedby={`${id}-saving`}>
      <legend className="mb-2 text-sm font-semibold text-paper">Compare plans for after your trial</legend>
      <div className="flex flex-wrap gap-2">
        {LISTING_PLAN_OPTIONS.map((plan) => (
          <label key={plan.id} className="relative cursor-pointer">
            <input
              type="radio"
              name={id}
              checked={selected === plan.id}
              onChange={() => setSelected(plan.id)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 flex-wrap items-center gap-x-2 rounded-md border border-line px-3 py-2 text-paper peer-checked:border-amber peer-checked:bg-amber peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-amber">
              <span className="font-semibold">{plan.label}</span>
              <span className="font-mono">{plan.amount} / {plan.interval}</span>
            </span>
          </label>
        ))}
      </div>
      <p id={`${id}-saving`} className="mt-2 text-sm text-paper-dim">
        {PLAN_COPY.yearlySaving} with the yearly plan.
      </p>
    </fieldset>
  );
}
