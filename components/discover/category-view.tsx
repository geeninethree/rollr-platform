"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CreatorGrid } from "@/components/discover/creator-grid";
import { SentenceSearch } from "@/components/discover/sentence-search";
import { EmptyState } from "@/components/ui/empty-state";
import { categoryBySlug, type CategorySlug } from "@/lib/categories";
import { CITIES } from "@/lib/cities";
import { directoryFilters, directoryStyles, type PageQuery } from "@/lib/directory-query";
import { EMPTY_FILTERS, filterCreators } from "@/lib/filters";
import { LAUNCH_FREE, PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import type { CreatorCardModel, SearchFilters } from "@/lib/types";

const listingCities = new Intl.ListFormat("en-IN", { type: "disjunction" }).format(CITIES.map(({ name }) => name));

/** One category's Contact Sheet: sentence search + photo-led grid. */
export function CategoryView({
  slug,
  creators: live,
  error,
  query,
}: {
  slug: CategorySlug;
  creators: CreatorCardModel[];
  error: string | null;
  query: PageQuery;
}) {
  const category = categoryBySlug(slug)!;
  const styles = useMemo(() => directoryStyles(category, live), [category, live]);
  const initial = useMemo(() => directoryFilters(query, styles), [query, styles]);
  return <CategoryResults key={JSON.stringify(initial)} {...{ category, live, error, initial, styles }} />;
}

function CategoryResults({ category, live, error, initial, styles }: {
  category: NonNullable<ReturnType<typeof categoryBySlug>>;
  live: CreatorCardModel[];
  error: string | null;
  initial: SearchFilters;
  styles: string[];
}) {
  const [filters, setFilters] = useState<SearchFilters>(initial);

  const creators = useMemo(
    () => filterCreators(live, filters, category.mode, category.medium),
    [live, filters, category.mode, category.medium]
  );

  return (
    <div className="space-y-8 pb-28 pt-8 lg:space-y-10 lg:pt-12">
      <SentenceSearch
        category={category}
        styles={styles}
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(EMPTY_FILTERS)}
        resultCount={creators.length}
      />

      <section
        id="directory-results"
        className="space-y-6"
        aria-label={`${category.label} on ROLLR`}
      >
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
            editorialOpening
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

      <section aria-labelledby="directory-listing-title" className="border-y border-line bg-card px-5 py-6 sm:px-8 lg:p-10">
        <div className="grid gap-5 pb-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <p className="editorial-meta mb-2 uppercase text-primary">For freelancers</p>
            <h2 id="directory-listing-title" className="editorial-title text-balance">Work in {listingCities}?</h2>
          </div>
          <Link href="/list" className="editorial-action bg-primary text-primary-foreground hover:bg-primary/90">
            List your work <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
        <dl className="grid divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="py-3 sm:pr-4">
            <dt className="font-bold"><span className="font-mono">0%</span> commission on every job</dt>
            <dd className="mt-1 text-muted-foreground">Clients pay you directly.</dd>
          </div>
          <div className="py-3 sm:px-4">
            <dt className="font-bold">{LAUNCH_FREE ? "Free during launch" : <>Listing free for <span className="font-mono">{TRIAL_DAYS}</span> days</>}</dt>
            <dd className="mt-1 text-muted-foreground">{LAUNCH_FREE ? "No card or payment needed." : PLAN_COPY.listing}</dd>
          </div>
          <div className="py-3 sm:pl-4">
            <dt className="font-bold">Your number stays private</dt>
            <dd className="mt-1 text-muted-foreground">Clients share their event details first.</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
