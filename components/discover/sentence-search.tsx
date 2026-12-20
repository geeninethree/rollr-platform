"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import type { CategoryDef } from "@/lib/categories";
import { hasActiveFilters } from "@/lib/filters";
import { BUDGET_BANDS, bandById } from "@/lib/budget";
import { thisWeekend, shortDay } from "@/lib/busy-dates";
import { CITY_AREAS, displayCity } from "@/lib/cities";
import type { SearchFilters } from "@/lib/types";
import { motion, useReducedMotion } from "motion/react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const fieldLabel = "block px-3 pt-2 font-mono text-xs uppercase tracking-wider text-muted-foreground";
const fieldControl = "block min-h-11 w-full min-w-0 rounded-md bg-transparent px-3 text-base focus-visible:ring-inset focus-visible:ring-offset-0";

function FilterSelect({ label, value, className, onChange, children }: {
  label: string;
  value: string;
  className: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className={cn("min-w-0", className)}>
      <span className={fieldLabel}>{label}</span>
      <span className="relative block">
        <select
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(fieldControl, "cursor-pointer appearance-none truncate pr-8", value && "text-amber")}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </span>
    </label>
  );
}

export function SentenceSearch({ category, styles, filters, onChange, onClear, resultCount, loading }: {
  category: CategoryDef;
  styles: string[];
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
  onClear: () => void;
  resultCount: number;
  loading?: boolean;
}) {
  const reduce = useReducedMotion();
  const kind = filters.categories[0] ?? "";
  const area = filters.locations[0] ?? "";
  const kindWord = kind.toLowerCase();
  const article = /^[aeiou]/i.test(kindWord || category.singular) ? "an" : "a";
  const active = hasActiveFilters(filters, category.mode);
  const [weekend, setWeekend] = useState<[string, string] | null>(null);
  useEffect(() => setWeekend(thisWeekend()), []);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        document.getElementById("directory-results")?.scrollIntoView({ block: "start" });
      }}
      className="space-y-4"
    >
      <h1 className="search-title">
        I need {article} {kindWord && <>{kindWord} </>}<span className="text-primary">{category.singular}</span>
        {area && <> in {CITY_AREAS.find(({ travelArea }) => travelArea === area)?.name ?? displayCity(area)}</>}
      </h1>
      <div>
        <div className="grid grid-cols-2 border-y border-line bg-[hsl(var(--surface-2))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto]">
          <FilterSelect label="Style" value={kind} className="border-b border-r border-line lg:border-b-0" onChange={(value) => onChange({ ...filters, categories: value ? [value] : [] })}>
            <option value="">any style</option>
            {styles.map((item) => <option key={item} value={item}>{displayCity(item).toLowerCase()}</option>)}
          </FilterSelect>
          <FilterSelect label="Area" value={area} className="border-b border-line lg:border-b-0 lg:border-r" onChange={(value) => onChange({ ...filters, locations: value ? [value] : [] })}>
            <option value="">any area</option>
            {CITY_AREAS.map(({ name, areas }) => (
              <optgroup key={name} label={name}>
                {areas.map((item) => <option key={item} value={item}>{item}</option>)}
              </optgroup>
            ))}
          </FilterSelect>
          <FilterSelect label="Budget" value={bandById(filters.budgetBand)?.id ?? ""} className="border-r border-line" onChange={(value) => onChange({ ...filters, budgetBand: value || undefined })}>
            <option value="">any budget</option>
            {BUDGET_BANDS.map((band) => <option key={band.id} value={band.id}>{band.label.toLowerCase()}</option>)}
          </FilterSelect>
          <label className="min-w-0 border-line lg:border-r">
            <span className={fieldLabel}>Date</span>
            <input
              type="date"
              value={filters.eventDate}
              onChange={(event) => onChange({ ...filters, eventDate: event.target.value })}
              className={cn(fieldControl, "font-mono", filters.eventDate && "text-amber")}
            />
          </label>
          <label className="col-span-2 min-w-0 border-t border-line lg:col-span-1 lg:border-r lg:border-t-0">
            <span className={fieldLabel}>Search</span>
            <input
              aria-label="Search by name, style or venue"
              value={filters.query}
              onChange={(event) => onChange({ ...filters, query: event.target.value })}
              placeholder="Name, style or venue"
              className={cn(fieldControl, "placeholder:text-muted-foreground", filters.query.trim() && "text-amber")}
            />
          </label>
          <button
            type="button"
            aria-pressed={Boolean(filters.freeWeekend)}
            title={weekend ? `${shortDay(weekend[0])} – ${shortDay(weekend[1])}` : undefined}
            onClick={() => onChange({ ...filters, freeWeekend: !filters.freeWeekend })}
            className={cn("col-span-2 flex min-h-11 items-center gap-2 border-t border-line px-3 text-left text-sm hover:text-amber focus-visible:ring-inset focus-visible:ring-offset-0 lg:col-span-1 lg:border-t-0", filters.freeWeekend && "text-amber")}
          >
            <span aria-hidden className="relative grid h-5 w-9 shrink-0 items-center rounded-full border border-line bg-ink">
              <motion.span layoutId={reduce ? undefined : "directory-weekend-pill"} layout={reduce ? false : "position"} transition={spring.snappy}
                className={cn("mx-0.5 grid size-4 place-items-center rounded-full",
                  filters.freeWeekend ? "justify-self-end bg-amber text-ink" : "justify-self-start bg-paper-dim")}>
                {filters.freeWeekend && <Check className="size-3" />}
              </motion.span>
            </span>
            Free this weekend
          </button>
        </div>
        <div className="editorial-meta flex min-h-11 flex-wrap items-center gap-x-3 border-b border-line">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <span role="status">
              {loading ? "Loading…" : `${resultCount} ${resultCount === 1 ? category.singular : category.label.toLowerCase()}`}
            </span>
            <span>
              <span className="whitespace-nowrap text-primary">0% commission</span> {"\u00B7"} pay creators directly
            </span>
          </div>
          {active && (
            <button type="button" onClick={onClear} className="ml-auto inline-flex min-h-11 items-center gap-1 hover:text-primary">
              <X size={14} aria-hidden /> Clear filters
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
