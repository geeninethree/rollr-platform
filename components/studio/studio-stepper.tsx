"use client";

import { Check, CircleAlert } from "lucide-react";
import {
  STUDIO_STEPS,
  isStepComplete,
  type StudioStepId,
} from "@/lib/studio-steps";
import type { StudioDraft } from "@/lib/studio";
import { cn } from "@/lib/utils";

type StudioStepperProps = {
  current: StudioStepId;
  draft: StudioDraft;
  onSelect: (id: StudioStepId) => void;
};

export function StudioStepper({ current, draft, onSelect }: StudioStepperProps) {
  const currentIdx = STUDIO_STEPS.findIndex((s) => s.id === current);

  return (
    <nav aria-label="Portfolio steps" className="w-full min-w-0">
      <ol className="flex gap-1.5 overflow-x-auto pb-1 sm:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STUDIO_STEPS.map((step, i) => {
          const done = isStepComplete(step.id, draft);
          const active = step.id === current;
          const hasIssue = !done && i < currentIdx;
          return (
            <li key={step.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-base font-medium transition-product",
                  active &&
                    "border-primary/50 bg-primary text-primary-foreground",
                  !active &&
                    done &&
                    "border-primary/30 bg-primary/10 text-primary",
                  !active &&
                    !done &&
                    "border-line bg-transparent text-paper-dim",
                  hasIssue && !active && "border-destructive/40 text-destructive"
                )}
              >
                <span className="font-mono tabular-nums">{step.number}</span>
                {step.short}
                {done && !active && <Check className="h-3 w-3" />}
                {hasIssue && !active && <CircleAlert className="h-3 w-3" />}
              </button>
            </li>
          );
        })}
      </ol>

      <ol className="hidden sm:grid sm:grid-cols-6 sm:gap-1.5">
        {STUDIO_STEPS.map((step, i) => {
          const done = isStepComplete(step.id, draft);
          const active = step.id === current;
          const hasIssue = !done && i < currentIdx;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                className={cn(
                  "flex w-full flex-col gap-1 border-y px-2.5 py-2.5 text-left transition-product",
                  active && "border-primary/40 bg-primary/12",
                  !active &&
                    done &&
                    "border-primary/20 bg-primary/[0.06] hover:border-primary/35",
                  !active &&
                    !done &&
                    "border-line bg-transparent hover:border-line",
                  hasIssue && !active && "border-destructive/30 bg-destructive/5"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full text-base font-semibold",
                      active && "bg-primary text-primary-foreground",
                      !active && done && "bg-primary/25 text-primary",
                      !active && !done && "bg-card text-paper-dim",
                      hasIssue && !active && "bg-destructive/20 text-destructive"
                    )}
                  >
                    {done && !active ? (
                      <Check className="h-3 w-3" />
                    ) : hasIssue && !active ? (
                      <CircleAlert className="h-3 w-3" />
                    ) : (
                      step.number
                    )}
                  </span>
                  <span
                    className={cn(
                      "truncate text-base font-medium",
                      active ? "text-paper" : "text-paper-dim",
                      hasIssue && !active && "text-destructive"
                    )}
                  >
                    {step.short}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
