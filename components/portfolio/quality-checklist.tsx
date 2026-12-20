import { Check, Circle } from "lucide-react";
import { qualityChecks } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";
import { cn } from "@/lib/utils";

type QualityChecklistProps = {
  creator: Pick<
    CreatorCardModel,
    | "full_name"
    | "bio"
    | "avatar_url"
    | "cover_url"
    | "works"
    | "links"
    | "service_modes"
    | "categories"
    | "sub_regions"
    | "tagline"
  >;
  score: number;
};

export function QualityChecklist({ creator, score }: QualityChecklistProps) {
  const checks = qualityChecks(creator);

  return (
    <div className="surface-panel space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="editorial-meta font-medium uppercase tracking-[0.12em] text-paper-dim">
          Quality
        </p>
        <p className="text-base font-semibold font-mono tabular-nums text-primary">
          {score}
          <span className="text-paper-dim">/100</span>
        </p>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-card">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500 ease-out-expo"
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>
      <ul className="space-y-2">
        {checks.map((c) => (
          <li key={c.id} className="flex items-start gap-2 text-base">
            {c.ok ? (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            ) : (
              <Circle
                className={cn(
                  "mt-0.5 h-3.5 w-3.5 shrink-0",
                  c.required ? "text-paper-dim" : "text-paper-dim"
                )}
              />
            )}
            <span
              className={cn(
                c.ok ? "text-paper" : "text-paper-dim",
                !c.required && !c.ok && "opacity-80"
              )}
            >
              {c.label}
              {!c.required && (
                <span className="text-paper-dim"> · optional</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-base leading-relaxed text-paper-dim">
        Complete the required items before you send your profile for review. ROLLR checks it before it goes live.
      </p>
    </div>
  );
}
