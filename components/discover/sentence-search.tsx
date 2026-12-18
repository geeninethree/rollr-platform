"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { DIRECTORY_CATEGORIES, type CategoryDef } from "@/lib/categories";
import { hasActiveFilters } from "@/lib/filters";
import { BUDGET_BANDS, bandById } from "@/lib/budget";
import { thisWeekend, shortDay } from "@/lib/busy-dates";
import { motion } from "motion/react";
import { spring } from "@/lib/motion";
import { EDIT_SPECIALTIES, SHOOT_CATEGORIES } from "@/lib/categories";
import { CITY_AREAS } from "@/lib/cities";
import type { SearchFilters } from "@/lib/types";
import { cn } from "@/lib/utils";

const ANY_KIND = "";
const ANY_AREA = "";

function article(word: string) {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

/**
 * A select that reads as one underlined word inside the sentence.
 * The visible word is a span sized to the current choice; the native
 * <select> sits invisibly on top so mobile gets the OS picker.
 */
function Slot({
  id,
  label,
  value,
  display,
  onChange,
  children,
  compact = false,
  selectRef,
  selectClassName,
}: {
  id: string;
  label: string;
  value: string;
  display: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  compact?: boolean;
  selectRef?: React.Ref<HTMLSelectElement>;
  selectClassName?: string;
}) {
  return (
    <span className="group relative inline-block max-w-full align-baseline [overflow-wrap:anywhere] sm:whitespace-nowrap">
      <span
        aria-hidden
        className={cn(
          "transition-colors duration-200 group-hover:border-foreground group-focus-within:border-foreground",
          compact
            ? "inline-flex min-h-9 items-center rounded-full border border-border px-3 font-mono text-[11px] uppercase tracking-wider text-foreground/70"
            : "border-b-[3px] border-primary text-primary"
        )}
      >
        {display}
        <span className={cn("ml-1 inline-block text-primary/80", !compact && "translate-y-[-0.12em] text-[0.45em]")}>▾</span>
      </span>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        ref={selectRef}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn("absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0", selectClassName)}
      >
        {children}
      </select>
    </span>
  );
}

/**
 * "I need a wedding photographer in Bandra" — sentence-style search
 * wired to the existing SearchFilters (categories, locations, date, query).
 */
export function SentenceSearch({
  category,
  filters,
  onChange,
  onClear,
  resultCount,
  loading,
}: {
  category: CategoryDef;
  filters: SearchFilters;
  onChange: (f: SearchFilters) => void;
  onClear: () => void;
  resultCount: number;
  loading?: boolean;
}) {
  const router = useRouter();
  const kinds: readonly string[] =
    category.mode === "edit" ? EDIT_SPECIALTIES : SHOOT_CATEGORIES;
  const kind = filters.categories[0] ?? ANY_KIND;
  const area = filters.locations[0] ?? ANY_AREA;
  const kindWord = kind ? kind.toLowerCase() : "";
  const anyStyle = "any style";
  const active = hasActiveFilters(filters, category.mode);
  const styleSelect = useRef<HTMLSelectElement>(null);
  const restoreStyleFocus = useRef(false);
  const [weekend, setWeekend] = useState<[string, string] | null>(null);
  useEffect(() => setWeekend(thisWeekend()), []);
  useEffect(() => {
    if (restoreStyleFocus.current) {
      styleSelect.current?.focus({ preventScroll: true });
      restoreStyleFocus.current = false;
    }
  }, [kind]);

  const stylePicker = (
    <Slot
      id="ss-kind"
      label="Style"
      value={kind}
      display={kindWord || anyStyle}
      compact={!kind}
      selectRef={styleSelect}
      onChange={(v) => {
        restoreStyleFocus.current = Boolean(v) !== Boolean(kind) && document.activeElement === styleSelect.current;
        onChange({ ...filters, categories: v ? [v] : [] });
      }}
    >
      <option value={ANY_KIND}>{anyStyle}</option>
      {kinds.map((k) => (
        <option key={k} value={k}>
          {k.toLowerCase()}
        </option>
      ))}
    </Slot>
  );

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        document
          .getElementById("directory-results")
          ?.scrollIntoView({ block: "start" });
      }}
      className="space-y-5"
    >
      <p className="font-display text-[2rem] font-extrabold uppercase leading-[1.1] [font-stretch:75%] [font-variation-settings:'wdth'_75] sm:text-5xl lg:text-6xl">
        <span className="text-foreground/50">I need {article(kindWord || category.singular)} </span>
        {kind && <>{stylePicker}{" "}</>}
        <Slot
          id="ss-category"
          label="Category"
          value={category.slug}
          display={category.singular}
          onChange={(slug) => {
            const next = DIRECTORY_CATEGORIES.find((c) => c.slug === slug);
            if (next) router.push(next.href, { scroll: false });
          }}
        >
          {DIRECTORY_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.singular}
            </option>
          ))}
        </Slot>{" "}
        <span className="text-foreground/50">in </span>
        <Slot
          id="ss-area"
          label="Area"
          value={area}
          display={area || "any area"}
          selectClassName="font-sans text-base font-normal normal-case [font-variation-settings:normal]"
          onChange={(v) => onChange({ ...filters, locations: v ? [v] : [] })}
        >
          <option value={ANY_AREA}>any area</option>
          {CITY_AREAS.map(({ name, areas }) => (
            <optgroup key={name} label={name}>
              {areas.map((area) => <option key={area} value={area}>{area}</option>)}
            </optgroup>
          ))}
        </Slot>{" "}
        <span className="text-foreground/50">for </span>
        <Slot
          id="ss-budget"
          label="Budget"
          value={filters.budgetBand ?? ""}
          display={bandById(filters.budgetBand)?.label.toLowerCase() ?? "any budget"}
          onChange={(v) => onChange({ ...filters, budgetBand: v || undefined })}
        >
          <option value="">any budget</option>
          {BUDGET_BANDS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label.toLowerCase()}
            </option>
          ))}
        </Slot>
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {!kind && stylePicker}
        <button
          type="button"
          aria-pressed={Boolean(filters.freeWeekend)}
          onClick={() => onChange({ ...filters, freeWeekend: !filters.freeWeekend })}
          className={cn(
            "relative inline-flex min-h-9 max-w-full flex-wrap items-center gap-x-2 gap-y-0 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors duration-200 active:scale-[0.97]",
            filters.freeWeekend
              ? "border-primary text-primary-foreground"
              : "border-border text-foreground/70 hover:border-foreground/50"
          )}
        >
          {filters.freeWeekend && (
            <motion.span layoutId="free-weekend" transition={spring.snappy} className="absolute inset-0 rounded-full bg-primary" />
          )}
          <span className="relative">● Free this weekend</span>
          {weekend && (
            <span className={cn("relative", !filters.freeWeekend && "text-muted-foreground")}>
              {shortDay(weekend[0])} – {shortDay(weekend[1])}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-11 flex-1 items-center gap-2 rounded-md border border-border px-3 focus-within:border-primary">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <label htmlFor="ss-query" className="sr-only">
            Search by name or style
          </label>
          <input
            id="ss-query"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder="Or search a name, style, venue…"
            className="h-full min-w-0 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <div className="flex items-center gap-3">
          <label htmlFor="ss-date" className="font-mono text-[11px] uppercase tracking-wider text-foreground/50">
            Date
          </label>
          <input
            id="ss-date"
            type="date"
            value={filters.eventDate}
            onChange={(e) => onChange({ ...filters, eventDate: e.target.value })}
            className="h-11 min-w-0 rounded-md border border-border bg-transparent px-3 font-mono text-sm focus:border-primary"
          />
        </div>
      </div>

      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-foreground/50">
        <span aria-live="polite">
          {loading ? "Loading…" : `${resultCount} ${resultCount === 1 ? category.singular : category.label.toLowerCase()}`}
        </span>
        {active && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-foreground/60 hover:text-foreground"
          >
            <X className="h-3 w-3" /> Clear
          </button>
        )}
      </div>
    </form>
  );
}
