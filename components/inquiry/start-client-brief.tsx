"use client";

import { SAMPLE_PROFILE_LABEL } from "@/lib/sample-profile";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { SendBriefButton } from "@/components/inquiry/send-brief-button";
import { publicCreatorLink, type BriefPrefill } from "@/lib/brief-prefill";
import { categoryBySlug, DIRECTORY_CATEGORIES, type CategorySlug } from "@/lib/categories";
import { CITIES, displayCity, sameCity } from "@/lib/cities";
import { filteredDirectoryHref } from "@/lib/directory-query";
import { EMPTY_FILTERS, filterCreators } from "@/lib/filters";
import { displayPriceForMode, priceLabelFrom } from "@/lib/format";
import type { CreatorCardModel } from "@/lib/types";

const field = "min-h-11 min-w-0 w-full rounded-md border border-line bg-ink px-3 text-base text-paper";

export function StartClientBrief({ creators, initial }: { creators: CreatorCardModel[]; initial: BriefPrefill }) {
  const [draft, setDraft] = useState(initial);
  const [destination, setDestination] = useState(initial.creator ?? "");
  const category = categoryBySlug(draft.craft) ?? DIRECTORY_CATEGORIES[0];
  const city = CITIES.find(({ name }) => sameCity(name, draft.city));
  const filters = { ...EMPTY_FILTERS, locations: city ? [city.travelArea] : [], eventDate: draft.date };
  const craftMatches = filterCreators(creators, EMPTY_FILTERS, category.mode, category.medium);
  const local = filterCreators(craftMatches, filters, category.mode, category.medium);
  const chosen = craftMatches.find(({ id }) => id === destination);
  const eligible = local.filter(({ is_sample }) => !is_sample);
  const options = chosen && !eligible.some(({ id }) => id === chosen.id) ? [chosen, ...eligible] : eligible;
  const selected = options.find(({ id }) => id === destination) ?? options[0];

  return (
    <section className="editorial-shell max-w-3xl pb-28 pt-8 sm:pt-14">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-primary underline-offset-4 hover:underline">Back to ROLLR</Link>
      <h1 className="editorial-title mb-6 mt-2">Share your event details</h1>
      <div className="space-y-5 rounded-xl border border-line bg-card p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid min-w-0 gap-1">
            <span className="editorial-meta">Category</span>
            <select aria-label="Category" className={field} value={draft.craft} onChange={(event) => {
              setDestination("");
              setDraft({ ...draft, craft: event.target.value as CategorySlug, style: "" });
            }}>
              {DIRECTORY_CATEGORIES.map(({ slug, label }) => <option key={slug} value={slug}>{label}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1">
            <span className="editorial-meta">City</span>
            <select aria-label="City" className={field} value={draft.city} onChange={(event) => {
              setDestination("");
              setDraft({ ...draft, city: event.target.value });
            }}>
              <option value="">All cities</option>
              {CITIES.map(({ name }) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1">
            <span className="editorial-meta">Budget</span>
            <input className={field} value={draft.budget} maxLength={80}
              onChange={(event) => setDraft({ ...draft, budget: event.target.value })} placeholder="Your budget in ₹" />
          </label>
          <label className="grid min-w-0 gap-1">
            <span className="editorial-meta">Date</span>
            <input type="date" className={field} value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })} />
          </label>
        </div>
        <label className="grid min-w-0 gap-1">
          <span className="editorial-meta">Notes</span>
          <textarea className={`${field} py-2`} value={draft.notes} maxLength={600} rows={4}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
        </label>
        {selected ? (
          <div className="space-y-3 border-t border-line pt-4">
            <label className="grid min-w-0 gap-1">
              <span className="editorial-meta">Send to</span>
              <select aria-label="Send to" className={field} value={selected.id} onChange={(event) => setDestination(event.target.value)}>
                {options.map(({ id, full_name, is_sample }) => <option key={id} value={id}>{displayCity(full_name)}{is_sample && ` — ${SAMPLE_PROFILE_LABEL}`}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href={publicCreatorLink(selected, draft.craft)} className="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline">
                View portfolio <ArrowUpRight size={15} aria-hidden />
              </Link>
              <p className="editorial-meta text-primary">{priceLabelFrom(displayPriceForMode(selected, category.mode, draft.style ? [draft.style] : undefined, category.medium))}</p>
            </div>
            <SendBriefButton key={selected.id} creator={selected} surface={category.mode} label="Continue to enquiry"
              size="default" variant="default" className="min-h-11" prefill={draft} />
          </div>
        ) : (
          <div className="border-t border-line pt-4">
            <p className="text-paper-dim">No matching profiles. Try another city, category or date.</p>
            <Link href={filteredDirectoryHref(category, filters)} className="inline-flex min-h-11 items-center gap-2 text-sm text-primary hover:underline">
              Browse {category.label.toLowerCase()} <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
