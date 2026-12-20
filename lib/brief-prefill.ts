import { categoryBySlug, DIRECTORY_CATEGORIES, type CategorySlug } from "@/lib/categories";
import { maskContact } from "@/lib/brief-contact";
import { CITIES, displayCity, sameCity } from "@/lib/cities";
import { readParam, validEventDate, type PageQuery } from "@/lib/directory-query";
import { creatorProfileHref } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";

export type BriefPrefill = {
  craft: CategorySlug;
  city: string;
  budget: string;
  notes: string;
  date: string;
  style: string;
  creator?: string;
};

export function readBriefPrefill(query: PageQuery): BriefPrefill {
  const craft = categoryBySlug(readParam(query, "craft")) ?? DIRECTORY_CATEGORIES[0];
  const city = CITIES.find(({ name }) => sameCity(name, readParam(query, "city")));
  return {
    craft: craft.slug,
    city: city?.name ?? "",
    budget: maskContact(readParam(query, "budget").slice(0, 80)),
    notes: displayCity(maskContact(readParam(query, "notes").slice(0, 600))),
    date: validEventDate(readParam(query, "date")),
    style: displayCity(maskContact(readParam(query, "style").slice(0, 80))),
    creator: readParam(query, "creator").slice(0, 80) || undefined,
  };
}

export function briefStartHref(prefill: Partial<BriefPrefill>) {
  const query = new URLSearchParams({ brief: "1" });
  for (const [key, value] of Object.entries(prefill)) {
    if (value) query.set(key, value);
  }
  return `/start?${query}`;
}

export function publicCreatorLink(creator: CreatorCardModel, craft: CategorySlug) {
  const category = categoryBySlug(craft) ?? DIRECTORY_CATEGORIES[0];
  // Old listings may use a phone number as a handle. Their public listing ID is an alternative.
  const handle = creator.handle && maskContact(creator.handle) === creator.handle ? creator.handle : undefined;
  return creatorProfileHref({ ...creator, handle }, category.mode, category.medium);
}
