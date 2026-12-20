"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  fetchPublicRateCardForCreator,
  formatRateMoney,
  type RateCard,
} from "@/lib/rate-cards";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type ProfileRateCardProps = {
  creatorUserId: string;
  creatorName: string;
};

/** Shows the creator’s public rate card packages on their profile. */
export function ProfileRateCard({
  creatorUserId,
  creatorName,
}: ProfileRateCardProps) {
  const [card, setCard] = useState<RateCard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !creatorUserId) {
        setLoading(false);
        return;
      }
      const result = await fetchPublicRateCardForCreator(
        supabase,
        creatorUserId
      );
      if (cancelled) return;
      setCard(result.card || null);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [creatorUserId]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-paper-dim">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading packages…
      </div>
    );
  }

  if (!card || card.packages.length === 0) return null;


  return (
    <section className="surface-panel space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.12em] text-primary">
            Packages
          </p>
          <h2 className="mt-1 text-lg font-semibold text-paper">
            {card.title || "Rate card"}
          </h2>
          {card.creator_tagline && (
            <p className="mt-1 text-sm text-paper-dim">{card.creator_tagline}</p>
          )}
        </div>
      </div>

      <ul className="divide-y divide-white/[0.06]">
        {card.packages.map((pkg, i) => (
          <li
            key={i}
            className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-paper">{pkg.name}</p>
              {pkg.description && (
                <p className="mt-0.5 text-sm leading-relaxed text-paper-dim">
                  {pkg.description}
                </p>
              )}
              {pkg.unit && (
                <p className="mt-1 text-sm uppercase tracking-wide text-paper-dim">
                  {pkg.unit}
                </p>
              )}
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-primary">
              {pkg.price > 0
                ? `From ${formatRateMoney(pkg.price)}`
                : "On request"}
            </p>
          </li>
        ))}
      </ul>

      <p className="text-sm leading-relaxed text-paper-dim">
        Estimated package prices from {creatorName}. Send an enquiry for a final quote. You pay them directly. ROLLR takes 0% commission.
      </p>
    </section>
  );
}
