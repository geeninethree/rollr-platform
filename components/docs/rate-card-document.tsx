import type { RateCard } from "@/lib/rate-cards";
import { formatRateMoney } from "@/lib/rate-cards";
import { PrintDocShell } from "@/components/docs/print-shell";

export function RateCardDocument({ card }: { card: RateCard }) {
  return (
    <PrintDocShell kicker={card.title || "Rate card"} status={card.status}>
      <div className="mt-8">
        <p className="text-xl font-semibold">{card.creator_name}</p>
        {card.creator_tagline && (
          <p className="mt-1 text-sm text-paper-dim print:text-ink">{card.creator_tagline}</p>
        )}
        <div className="mt-2 flex flex-wrap gap-3 text-sm text-paper-dim print:text-ink">
          {card.creator_email && <span>{card.creator_email}</span>}
          {card.creator_phone && <span>{card.creator_phone}</span>}
        </div>
      </div>

      <ul className="mt-10 space-y-4">
        {card.packages.map((pkg, i) => (
          <li
            key={i}
            className="flex flex-wrap items-start justify-between gap-3 border-b border-line print:border-paper-dim pb-4"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{pkg.name}</p>
              {pkg.description && (
                <p className="mt-1 text-sm text-paper-dim print:text-ink">{pkg.description}</p>
              )}
              {pkg.unit && (
                <p className="mt-1 font-mono text-xs uppercase tracking-wide text-paper-dim print:text-ink">
                  {pkg.unit}
                </p>
              )}
            </div>
            <p className="shrink-0 text-base font-semibold font-mono tabular-nums text-primary print:text-ink">
              {pkg.price > 0 ? `From ${formatRateMoney(pkg.price)}` : "On request"}
            </p>
          </li>
        ))}
      </ul>

      {card.notes && (
        <p className="mt-8 text-sm leading-relaxed text-paper-dim print:text-ink">
          {card.notes}
        </p>
      )}
    </PrintDocShell>
  );
}
