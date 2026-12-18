"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CreatorGrid } from "@/components/discover/creator-grid";
import { SentenceSearch } from "@/components/discover/sentence-search";
import { Reveal } from "@/components/motion/reveal";
import { EmptyState } from "@/components/ui/empty-state";
import { categoryBySlug, type CategorySlug } from "@/lib/categories";
import { cityNames } from "@/lib/cities";
import { EMPTY_FILTERS, filterCreators } from "@/lib/filters";
import { PLAN_COPY } from "@/lib/plans";
import type { CreatorCardModel, SearchFilters } from "@/lib/types";

/** One category's Contact Sheet: sentence search + photo-led grid. */
export function CategoryView({
  slug,
  creators: live,
  error,
}: {
  slug: CategorySlug;
  creators: CreatorCardModel[];
  error: string | null;
}) {
  const category = categoryBySlug(slug)!;
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);

  const creators = useMemo(
    () => filterCreators(live, filters, category.mode, category.medium),
    [live, filters, category.mode, category.medium]
  );

  return (
    <div className="space-y-12 pb-24 pt-6 sm:space-y-16 sm:pt-8">
      <SentenceSearch
        category={category}
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_FILTERS)}
        resultCount={creators.length}
      />

      <section
        id="directory-results"
        className="scroll-mt-24 space-y-6"
        aria-label={`${category.label} contact sheet`}
      >
        <div className="flex items-end justify-between gap-3 border-b border-border pb-3">
          <h2 className="text-2xl sm:text-3xl">{category.label}</h2>
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Contact sheet · {creators.length}
          </span>
        </div>

        {error && (
          <p className="border border-destructive/50 px-4 py-3 text-sm text-foreground/85">
            {error}
          </p>
        )}

        {live.length === 0 && !error ? (
          <EmptyState
            title={`No ${category.label.toLowerCase()} listed yet`}
            body={`We review every portfolio before it goes live. ${PLAN_COPY.short}`}
            primary={{
              label: "List your work",
              href: "/start",
            }}
            secondary={{ label: "Pricing", href: "/list" }}
          />
        ) : !error && (
          <CreatorGrid
            creators={creators}
            surface={category.mode}
            medium={category.medium}
            categories={filters.categories}
            eventDate={filters.eventDate || undefined}
            onClearFilters={() => setFilters(EMPTY_FILTERS)}
            emptyTitle={`No ${category.label.toLowerCase()} match`}
            emptyBody="Try another area or kind of work, or clear filters."
          />
        )}
      </section>

      <Reveal className="flex flex-col items-start justify-between gap-4 border-t border-border pt-8 sm:flex-row sm:items-center">
        <p className="max-w-lg text-[15px] text-foreground/70">
          Work in {cityNames}? {PLAN_COPY.short} Clients brief you first; your number stays private.
        </p>
        <Link
          href="/start"
          className="font-mono text-xs uppercase tracking-wider text-primary underline-offset-4 hover:underline"
        >
          List your work →
        </Link>
      </Reveal>
    </div>
  );
}
