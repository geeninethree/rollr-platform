import { CITIES, CITY_AREAS, sameCity } from "@/lib/cities";
import { EDIT_SPECIALTIES, SHOOT_CATEGORIES, type CategoryDef } from "@/lib/categories";
import { EMPTY_FILTERS } from "@/lib/filters";
import type { CreatorCardModel, SearchFilters } from "@/lib/types";

export type PageQuery = Record<string, string | string[] | undefined>;

export function readParam(query: PageQuery, key: string) {
  const value = query[key];
  return typeof value === "string" ? value.trim() : "";
}

export function validEventDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : "";
}

export function directoryStyles(category: CategoryDef, creators: CreatorCardModel[]) {
  const configured = category.mode === "edit" ? EDIT_SPECIALTIES : SHOOT_CATEGORIES;
  const listed = creators.flatMap((creator) =>
    category.mode === "edit" ? [...(creator.edit_specialties ?? []), ...creator.categories] : creator.categories);
  return Array.from(new Set([...configured, ...listed]));
}

export function directoryFilters(query: PageQuery, styles: string[]): SearchFilters {
  const city = CITIES.find(({ name }) => sameCity(name, readParam(query, "city")));
  const style = readParam(query, "style");
  const area = readParam(query, "area");
  const location = city?.travelArea ?? CITY_AREAS.flatMap(({ areas }) => [...areas]).find((value) => value === area);
  return {
    ...EMPTY_FILTERS,
    locations: location ? [location] : [],
    categories: styles.includes(style) ? [style] : [],
    eventDate: validEventDate(readParam(query, "date")),
  };
}

export function filteredDirectoryHref(category: CategoryDef, filters: SearchFilters) {
  const params = new URLSearchParams();
  const location = filters.locations[0];
  const city = CITIES.find(({ travelArea }) => travelArea === location);
  if (city) params.set("city", city.name);
  else if (location) params.set("area", location);
  if (filters.categories[0]) params.set("style", filters.categories[0]);
  if (filters.eventDate) params.set("date", filters.eventDate);
  return params.size ? `${category.href}?${params}` : category.href;
}
