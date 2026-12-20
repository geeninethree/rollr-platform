"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { CreatorGrid } from "@/components/discover/creator-grid";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { DIRECTORY_CATEGORIES, type CategorySlug } from "@/lib/categories";
import { CITIES, displayCity } from "@/lib/cities";
import { filteredDirectoryHref } from "@/lib/directory-query";
import { EMPTY_FILTERS, filterCreators } from "@/lib/filters";
import { spring } from "@/lib/motion";
import type { CreatorCardModel, SearchFilters } from "@/lib/types";

const field = "min-h-11 min-w-0 w-full rounded-md border border-line bg-card px-3 text-base";

export function CategoryChooser({ creators, reservedPhotos }: { creators: CreatorCardModel[]; reservedPhotos: string[] }) {
  const [category, setCategory] = useState(DIRECTORY_CATEGORIES[0]);
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const reduce = useReducedMotion();
  const id = useId();
  const tabs = useRef<Partial<Record<CategorySlug, HTMLButtonElement | null>>>({});
  const all = filterCreators(creators, EMPTY_FILTERS, category.mode, category.medium);
  const styles = Array.from(new Set(all.flatMap((creator) =>
    category.mode === "edit" ? [...(creator.edit_specialties ?? []), ...creator.categories] : creator.categories))).sort();
  const supportsDates = all.some(({ availability_confirmed_at, busy_dates }) => availability_confirmed_at || busy_dates?.length);
  const matches = filterCreators(all, filters, category.mode, category.medium);

  function switchCraft(index: number) {
    const next = DIRECTORY_CATEGORIES[index];
    if (next === category) return;
    setCategory(next);
    setFilters((previous) => ({ ...previous, categories: [] }));
  }

  return (
    <section className="editorial-shell border-t border-line pb-8 pt-7 lg:pb-12 lg:pt-10" id="browse-by-craft" aria-labelledby="craft-heading">
      <EditorialReveal className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h2 className="editorial-title" id="craft-heading">What do you need?</h2>
        <Link href={filteredDirectoryHref(category, filters)}
          aria-label={`See all ${matches.length} ${category.label.toLowerCase()} in directory`}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">
          See all <span className="font-mono">{matches.length}</span> in directory <ArrowUpRight size={17} aria-hidden />
        </Link>
      </EditorialReveal>
      <LayoutGroup id={id}>
        <div role="tablist" aria-label="Category"
          className="mb-4 flex flex-wrap gap-1 rounded-xl border border-line bg-card p-1 sm:w-fit">
          {DIRECTORY_CATEGORIES.map((craft, index) => {
            const active = craft === category;
            return (
              <button key={craft.slug} ref={(element) => { tabs.current[craft.slug] = element; }}
                role="tab" type="button" id={`${id}-${craft.slug}`} aria-selected={active}
                aria-controls={`${id}-results`} tabIndex={active ? 0 : -1}
                onClick={() => switchCraft(index)}
                onKeyDown={(event) => {
                  const last = DIRECTORY_CATEGORIES.length - 1;
                  const next = event.key === "Home" ? 0 : event.key === "End" ? last :
                    event.key === "ArrowRight" ? (index + 1) % (last + 1) :
                    event.key === "ArrowLeft" ? (index + last) % (last + 1) : -1;
                  if (next < 0) return;
                  event.preventDefault();
                  switchCraft(next);
                  tabs.current[DIRECTORY_CATEGORIES[next].slug]?.focus();
                }}
                className="relative isolate min-h-11 flex-1 whitespace-nowrap rounded-full px-2 text-xs font-bold hover:text-paper aria-selected:text-ink aria-selected:hover:text-ink sm:px-5 sm:text-sm">
                {active && <motion.span layoutId={reduce ? undefined : "craft-pill"} transition={spring.snappy}
                  className="absolute inset-0 -z-10 rounded-full bg-primary" />}
                {craft.label}
              </button>
            );
          })}
        </div>
      </LayoutGroup>
      <div role="tabpanel" id={`${id}-results`} aria-labelledby={`${id}-${category.slug}`} tabIndex={0}>
        <div className="mb-5 grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
          <label className="min-w-0 sm:w-40">
            <span className="editorial-meta mb-1 block">City</span>
            <select aria-label="City" className={field} value={filters.locations[0] ?? ""}
              onChange={(event) => setFilters({ ...filters, locations: event.target.value ? [event.target.value] : [] })}>
              <option value="">All cities</option>
              {CITIES.map(({ name, travelArea }) => <option key={name} value={travelArea}>{name}</option>)}
            </select>
          </label>
          {styles.length > 0 && (
            <label className="min-w-0 sm:w-48">
              <span className="editorial-meta mb-1 block">Style</span>
              <select aria-label="Style" className={field} value={filters.categories[0] ?? ""}
                onChange={(event) => setFilters({ ...filters, categories: event.target.value ? [event.target.value] : [] })}>
                <option value="">All styles</option>
                {styles.map((style) => <option key={style} value={style}>{displayCity(style)}</option>)}
              </select>
            </label>
          )}
          {(supportsDates || filters.eventDate) && (
            <label className="min-w-0 sm:w-48">
              <span className="editorial-meta mb-1 block">Date</span>
              <input type="date" className={`${field} font-mono`} value={filters.eventDate}
                onChange={(event) => setFilters({ ...filters, eventDate: event.target.value })} />
            </label>
          )}
        </div>
        <p role="status" className="sr-only">{matches.length} {category.label.toLowerCase()} match</p>
        <CreatorGrid creators={matches.slice(0, 3)} surface={category.mode} medium={category.medium} compact
          categories={filters.categories} eventDate={filters.eventDate} reservedPhotos={reservedPhotos}
          emptyTitle={`No ${category.label.toLowerCase()} match`}
          emptyBody="Try another city, style or date." onClearFilters={() => setFilters(EMPTY_FILTERS)} />
      </div>
    </section>
  );
}
