import { areasForCities, CITIES } from "@/lib/cities";
import { instagramUrl, parseInstagram, parseWebsite, parseWorkLink } from "@/lib/links";
import { ruleById, rulesForRole, type PortfolioRule } from "@/lib/portfolio-rules";
import { getPriceGuide } from "@/lib/pricing";

export const ONBOARDING_ROLES = [
  { id: "photographer", label: "Photographer" },
  { id: "videographer", label: "Videographer" },
  { id: "editor", label: "Editor" },
] as const;

export type OnboardingRole = PortfolioRule["role"];
export type OnboardingPhoto = { url: string; proof: string; fingerprint: string; name: string };
export const AVAILABILITY_STEP = 6;
export const SIGNUP_DONE_STEP = 7;

export type OnboardingDraft = {
  roles: OnboardingRole[];
  ruleIds: string[];
  name: string;
  city: string;
  area?: string;
  presence: string;
  handle: string;
  photos: OnboardingPhoto[];
  clips: string[];
  editSample: "pairs" | "reels";
  filmLink: string;
  price: string;
  busyDates?: string[];
  submitted: boolean;
  step: number;
};
export type OnboardingSnapshot = {
  trialEndsAt?: string;
  availabilityConfirmedAt?: string;
  id: string;
  version: number;
  draft: OnboardingDraft | null;
  published: boolean;
  listingId?: string;
  missing?: string;
};

export const EMPTY_DRAFT: OnboardingDraft = {
  roles: [], ruleIds: [], name: "", city: CITIES[0].name, presence: "", handle: "",
  photos: [], clips: [], editSample: "pairs", filmLink: "", price: "", submitted: false, step: 0,
};

export function parsePresence(raw: string) {
  const value = raw.trim();
  let instagram: string | null = null;
  if (value.startsWith("@")) {
    instagram = parseInstagram(value);
  } else {
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (!url.username && !url.password && /^(?:(?:www|m)\.)?instagram\.com$/i.test(url.hostname)) {
        const path = url.pathname.split("/").filter(Boolean);
        if (path.length === 1 && !/^(p|reel|reels|stories|explore|accounts|direct)$/i.test(path[0])) {
          instagram = parseInstagram(path[0]);
        }
      }
    } catch {
      // An incomplete field stays incomplete while the creator types.
    }
  }
  return { instagram, website: instagram ? null : parseWebsite(value) };
}

export function normalizedPresence(raw: string) {
  const { instagram, website } = parsePresence(raw);
  return instagram ? instagramUrl(instagram) : website;
}

export function suggestHandle(presence: string, name: string) {
  const { instagram } = parsePresence(presence);
  const suggested = normalizeHandle(instagram ?? name);
  return suggested.length >= 2 ? suggested : suggested ? `${suggested}_` : "creator";
}

export function normalizeHandle(raw: string) {
  return raw.toLowerCase().replace(/\./g, "_").replace(/[^a-z0-9_]/g, "").slice(0, 40);
}

export function onboardingHandle(draft: OnboardingDraft) {
  return draft.handle || suggestHandle(draft.presence, draft.name);
}

export function onboardingRules(draft: OnboardingDraft) {
  const role = draft.roles[0];
  if (!role) return [];
  const rules = rulesForRole(role);
  if (rules.length === 1) return rules;
  return Array.from(new Set(draft.ruleIds)).flatMap((id) => {
    const rule = ruleById(id);
    return rule?.role === role ? [rule] : [];
  });
}

export function onboardingRule(draft: OnboardingDraft) {
  return onboardingRules(draft)[0];
}

export function onboardingGuide(rule: PortfolioRule) {
  return getPriceGuide(rule.categories[0], rule.role === "editor" ? "edit" : "shoot");
}

export function onboardingPrice(raw: string) {
  if (!/^\d{1,9}$/.test(raw)) return 0;
  return Number(raw);
}

export function workLinks(raw: string[]) {
  return Array.from(new Set(raw.map((link) => {
    const url = parseWorkLink(link);
    if (!url) return null;
    const clean = new URL(url);
    clean.hash = "";
    return clean.toString();
  }).filter((link): link is string => Boolean(link))));
}

function object(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
}

function str(raw: unknown, max: number) {
  return typeof raw === "string" ? raw.slice(0, max) : "";
}

function list(raw: unknown): unknown[] {
  return Array.isArray(raw) ? raw : [];
}

/** Keep partially typed answers while bounding the server draft. */
export function readOnboardingDraft(raw: unknown): OnboardingDraft {
  const d = object(raw);
  const roles = Array.from(new Set(list(d.roles).filter((role): role is OnboardingRole =>
    ONBOARDING_ROLES.some(({ id }) => id === role)
  )));
  // A submitted draft at step 6 predates the availability screen.
  const step = d.submitted === true && d.step === AVAILABILITY_STEP
    ? SIGNUP_DONE_STEP
    : Number.isInteger(d.step) ? Math.max(0, Math.min(SIGNUP_DONE_STEP, Number(d.step))) : 0;
  const busyDates = Array.isArray(d.busyDates) ? Array.from(new Set(d.busyDates.slice(0, 42).filter(
    (day): day is string => {
      if (typeof day !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) return false;
      const date = new Date(day);
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
    }
  ))).sort() : undefined;
  // Older drafts saved just the portfolio rule.
  const rawRuleIds = Array.isArray(d.ruleIds) ? d.ruleIds : [d.ruleId];
  const rules = onboardingRules({
    ...EMPTY_DRAFT, roles, ruleIds: rawRuleIds.filter((id): id is string => typeof id === "string"),
  });
  const [rule] = rules;
  const city = CITIES.find(({ name }) => name === d.city || (name === "Bengaluru" && typeof d.city === "string" && d.city.toLowerCase() === "bangalore"))?.name ?? CITIES[0].name;
  const area = str(d.area, 100);
  const photoLimit = rule?.kind === "before_after" ? rule.max * 2 : rule?.kind === "photo" ? rule.max : 0;
  const photos = list(d.photos).slice(0, photoLimit).flatMap((raw) => {
    const p = object(raw);
    const url = str(p.url, 2048);
    const proof = str(p.proof, 64);
    const fingerprint = str(p.fingerprint, 64);
    return url && proof && /^[a-f0-9]{64}$/.test(fingerprint) ? [{ url, proof, fingerprint, name: str(p.name, 120) }] : [];
  });
  return {
    roles, ruleIds: rules.map(({ id }) => id), name: str(d.name, 80),
    city,
    area: areasForCities([city]).includes(area) ? area : undefined,
    presence: str(d.presence, 1024), handle: normalizeHandle(str(d.handle, 80)),
    photos, clips: list(d.clips).slice(0, rule?.max ?? 0).map((url) => str(url, 1024)),
    editSample: d.editSample === "reels" ? "reels" : "pairs",
    filmLink: str(d.filmLink, 1024), price: str(d.price, 9),
    busyDates,
    submitted: d.submitted === true, step,
  };
}

const KEY = "rollr.onboarding.v2";
export type LocalOnboarding = {
  draft: OnboardingDraft;
  owner?: string;
  version?: number;
  dirty?: boolean;
};

export function loadDraft(): LocalOnboarding {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved: LocalOnboarding = JSON.parse(raw);
      return { ...saved, draft: readOnboardingDraft(saved.draft) };
    }
    const legacy = object(JSON.parse(localStorage.getItem("rollr.onboarding.v1") ?? "null"));
    const steps = [0, 0, 1, 1, 3, 3, 2, 3, 3, 3, 3, 3];
    return { draft: readOnboardingDraft({
      ...legacy, roles: legacy.role ? [legacy.role] : [],
      presence: legacy.instagram ? `@${parseInstagram(str(legacy.instagram, 120)) ?? ""}` : legacy.website,
      price: legacy.price ? String(legacy.price) : "", step: steps[Number(legacy.step)] ?? 0,
    }) };
  } catch {
    return { draft: EMPTY_DRAFT };
  }
}

export function saveDraft(local: LocalOnboarding) {
  try {
    localStorage.setItem(KEY, JSON.stringify(local));
  } catch {
    // Server saves still work when device storage is unavailable.
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem("rollr.onboarding.v1");
    localStorage.removeItem("rollr.onboarding.v1.demo");
    sessionStorage.removeItem("rollr.signup.phone");
  } catch {
    // Device storage is optional.
  }
}
