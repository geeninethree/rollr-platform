"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { EDIT_SPECIALTIES, SHOOT_CATEGORIES, type CategoryDef } from "@/lib/categories";
import { hasActiveFilters } from "@/lib/filters";
import { BUDGET_BANDS, bandById } from "@/lib/budget";
import { thisWeekend, shortDay } from "@/lib/busy-dates";
import { CITY_AREAS } from "@/lib/cities";
import type { SearchFilters } from "@/lib/types";
import { cn } from "@/lib/utils";

function FilterSelect({ label, value, display, onChange, children }: {
  label: string;
  value: string;
  display: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="relative inline-flex min-h-11 items-center gap-2 rounded-full border border-input px-3 text-sm text-foreground hover:border-primary focus-within:border-primary">
      <span aria-hidden>{display} <span className="text-primary">▾</span></span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0">
        {children}
      </select>
    </label>
  );
}

export function SentenceSearch({ category, filters, onChange, onClear, resultCount, loading }: {
  category: CategoryDef;
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
  onClear: () => void;
  resultCount: number;
  loading?: boolean;
}) {
  const kinds: readonly string[] = category.mode === "edit" ? EDIT_SPECIALTIES : SHOOT_CATEGORIES;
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
        {area && <> in {area}</>}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="Style" value={kind} display={kindWord || "any style"} onChange={(value) => onChange({ ...filters, categories: value ? [value] : [] })}>
          <option value="">any style</option>
          {kinds.map((item) => <option key={item} value={item}>{item.toLowerCase()}</option>)}
        </FilterSelect>
        <FilterSelect label="Area" value={area} display={area || "any area"} onChange={(value) => onChange({ ...filters, locations: value ? [value] : [] })}>
          <option value="">any area</option>
          {CITY_AREAS.map(({ name, areas }) => (
            <optgroup key={name} label={name}>
              {areas.map((item) => <option key={item} value={item}>{item}</option>)}
            </optgroup>
          ))}
        </FilterSelect>
        <FilterSelect label="Budget" value={filters.budgetBand ?? ""} display={bandById(filters.budgetBand)?.label.toLowerCase() ?? "any budget"} onChange={(value) => onChange({ ...filters, budgetBand: value || undefined })}>
          <option value="">any budget</option>
          {BUDGET_BANDS.map((band) => <option key={band.id} value={band.id}>{band.label.toLowerCase()}</option>)}
        </FilterSelect>
        <button
          type="button"
          aria-pressed={Boolean(filters.freeWeekend)}
          title={weekend ? `${shortDay(weekend[0])} – ${shortDay(weekend[1])}` : undefined}
          onClick={() => onChange({ ...filters, freeWeekend: !filters.freeWeekend })}
          className={cn("min-h-11 rounded-full border px-3 text-sm", filters.freeWeekend ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary")}
        >
          Free this weekend
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 min-w-[min(100%,15rem)] flex-1 items-center gap-2 rounded-md border border-input px-3 focus-within:border-primary">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="sr-only">Search by name or style</span>
          <input
            value={filters.query}
            onChange={(event) => onChange({ ...filters, query: event.target.value })}
            placeholder="Name, style or venue"
            className="min-h-11 min-w-0 w-full bg-transparent text-base placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 editorial-meta">
          Date
          <input
            type="date"
            value={filters.eventDate}
            onChange={(event) => onChange({ ...filters, eventDate: event.target.value })}
            className="min-h-11 min-w-0 rounded-md border border-input bg-transparent px-3 font-mono text-base"
          />
        </label>
      </div>
      <div className="flex min-h-11 items-center justify-between gap-3 border-y border-line editorial-meta">
        <span role="status">
          {loading ? "Loading…" : `${resultCount} ${resultCount === 1 ? category.singular : category.label.toLowerCase()}`}
        </span>
        {active && (
          <button type="button" onClick={onClear} className="inline-flex min-h-11 items-center gap-1 hover:text-primary">
            <X size={14} aria-hidden /> Clear filters
          </button>
        )}
      </div>
    </form>
  );
}
