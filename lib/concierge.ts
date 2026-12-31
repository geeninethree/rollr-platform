import { SAMPLE_ENQUIRY_NOTICE } from "@/lib/sample-profile";
import { addDays, isAvailabilityStale, isBusy, isoDay, thisWeekend } from "@/lib/busy-dates";
import { maskContact } from "@/lib/brief-contact";
import { briefStartHref, publicCreatorLink, type BriefPrefill } from "@/lib/brief-prefill";
import { BUSINESS_KIT_TOOLS } from "@/lib/business-kit";
import { categoryBySlug, DIRECTORY_CATEGORIES, matchesCategory, type CategoryDef } from "@/lib/categories";
import { CITIES, CITY_AREAS, displayCity, LOCATION_ALIASES, sameCity } from "@/lib/cities";
import { validEventDate } from "@/lib/directory-query";
import { displayPriceForMode, formatPriceInr, priceLabelFrom } from "@/lib/format";
import { LAUNCH_FREE, PLAN_COPY } from "@/lib/plans";
import { coverForMode } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";

export type ConciergeCard = {
  name: string;
  photo: string | null;
  craft: string;
  city: string;
  price: string;
  href: string;
  isSample: boolean;
  briefHref?: string;
};

export type ConciergeReply = {
  text: string;
  cards?: ConciergeCard[];
  action?: { label: string; href: string };
};

const privacy = "Freelancers’ phone numbers stay private. Only after accepting an enquiry can they open WhatsApp to message the client. If your enquiry is accepted, wait for their message.";
const commission = `${PLAN_COPY.promise} Clients pay you directly. ${PLAN_COPY.listing}${LAUNCH_FREE ? "" : ` ${PLAN_COPY.onlinePayment}`}`;

export function conciergeFaq(prompt: string): ConciergeReply | undefined {
  if (/\b(business kit|tools?|invoic\w*|rate cards?|quotes?|gst)\b/i.test(prompt)) {
    return {
      text: "Free tools include " + new Intl.ListFormat("en-IN").format(BUSINESS_KIT_TOOLS.map(({ title }) => title)) + ". Sign in as a freelancer to use them.",
      action: { label: "Explore free tools", href: "/tools" },
    };
  }
  if (/\b(commission|trial|listing (?:fees?|cost)|(?:fee|cost) to list|free during launch|membership|subscription|pricing|monthly|yearly|annual(?:ly)?|no card)\b/i.test(prompt)) return {
    text: commission, action: { label: LAUNCH_FREE ? "List your work" : "See membership plans", href: "/list" },
  };
  if (/\b(whatsapp|privacy|phone numbers?|contact details)\b/i.test(prompt)) return { text: privacy };
  if (/\b(list (?:my|your)(?: own)? (?:work|business|portfolio)|(?:my|your) listing|join rollr|publish|how (?:do|can) i list)\b/i.test(prompt)) return {
    text: "Add work samples and a starting package price, then verify your WhatsApp number. ROLLR checks your work before your profile goes live. " + PLAN_COPY.listing,
    action: { label: "List your work", href: "/start" },
  };
  if (/\b(how (?:does|do) (?:rollr|it|briefs?) work|what is rollr|how (?:do|can) i (?:book|hire)|(?:which|what) cities)\b/i.test(prompt)) return {
    text: "Browse photographers, videographers and editors in " + CITIES.map(({ name }) => name).join(" and ") + ". Choose someone whose work you like and send your event details, date and budget. If they accept, they’ll message you on WhatsApp. You pay them directly. ROLLR takes 0% commission.",
    action: { label: "Browse work", href: "/#browse-by-craft" },
  };
}

const styleHints = [
  { pattern: /\bweddings?\b/i, shoot: "Wedding", edit: "Wedding film" },
  { pattern: /\b(corporate|conference|conferences|office event)\b/i, shoot: "Corporate", edit: "Corporate highlight" },
  { pattern: /\b(concerts?|festivals?|live music|gigs?)\b/i, shoot: "Concert", edit: "Multi-cam edit" },
  { pattern: /\b(nightclubs?|nightlife|club nights?)\b/i, shoot: "Nightclub", edit: "Reels / vertical" },
  { pattern: /\b(portraits?|headshots?|fashion|lookbooks?|models?)\b/i, shoot: "Fashion", edit: "Colour grade" },
  { pattern: /\b(products?|commercials?|commercial|brand(?:ed)?|food|e-commerce)\b/i, shoot: "Product", edit: "Product polish" },
  { pattern: /\b(real estate|interiors?|property)\b/i, shoot: "Real Estate", edit: "Colour grade" },
  { pattern: /\b(podcasts?)\b/i, shoot: "Podcasts", edit: "Multi-cam edit" },
  { pattern: /\b(reels?|vertical|tiktok|instagram|social shorts?)\b/i, shoot: "", edit: "Reels / vertical" },
  { pattern: /\b(colou?r grad(?:e|es|ing)|colou?rist)\b/i, shoot: "", edit: "Colour grade" },
  { pattern: /\b(same.day teaser|teasers?|trailers?)\b/i, shoot: "", edit: "Same-day teaser" },
  { pattern: /\b(birthdays?|parties|baby shower|personal events?)\b/i, shoot: "Personal Events", edit: "Reels / vertical" },
];

const amount = String.raw`(\d{1,3}(?:,\d{2,3})+|\d{1,6}(?:\.\d{1,2})?)\s*(lakhs?|k|l)?`;
const currency = String.raw`(?:₹|\?|rs\.?\s*|inr\s*)`;
const moneyRange = new RegExp(String.raw`(?:${currency}\s*)?\b${amount}\s*(?:[-–—]|\bto\b)\s*(?:${currency}\s*)?${amount}\b`, "i");
const singleMoney = new RegExp(String.raw`(?:${currency}\s*|\b(?:under|below|max(?:imum)?|up to|around|about|budget(?: of)?|at most|over|above|at least)\s+)(?:${currency}\s*)?${amount}\b`, "i");
const shortMoney = new RegExp(String.raw`\b${amount.slice(0, -1)}\b`, "i");
const inr = (value: string, unit = "") =>
  Number(value.replace(/,/g, "")) * (/^k$/i.test(unit) ? 1000 : /^l/i.test(unit) ? 100000 : 1);

function budgetFrom(text: string) {
  const range = text.match(moneyRange);
  if (range && !/^\d{4}-\d{2}-\d{2}$/.test(range[0]) &&
      (range[2] || range[4] || inr(range[1]) >= 1000 && inr(range[3]) >= 1000)) {
    const values = [inr(range[1], range[2] || range[4]), inr(range[3], range[4] || range[2])];
    return { min: Math.min(...values), max: Math.max(...values) };
  }
  const single = text.match(singleMoney) ?? text.match(shortMoney);
  if (!single) return {};
  const value = inr(single[1], single[2]);
  return /\b(over|above|at least)\b/i.test(single[0]) ? { min: value } : { max: value };
}

function dateFrom(text: string) {
  const iso = validEventDate(text.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ?? "");
  if (iso) return { date: iso, weekend: false };
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date());
  const now = new Date(`${today}T12:00:00`);
  if (/\btoday\b/i.test(text)) return { date: today, weekend: false };
  if (/\btomorrow\b/i.test(text)) return { date: isoDay(addDays(now, 1)), weekend: false };
  if (/\bnext weekend\b/i.test(text)) return { date: isoDay(addDays(now, (6 - now.getDay()) + 7)), weekend: true };
  if (/\bweekend\b/i.test(text)) {
    const [saturday, sunday] = thisWeekend(now);
    return { date: saturday, weekend: saturday !== sunday };
  }

  const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const dayOfWeek = text.match(/\b(?:(next|this)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
  if (dayOfWeek) {
    const offset = (weekdays.indexOf(dayOfWeek[2].toLowerCase()) - now.getDay() + 7) % 7;
    const days = dayOfWeek[1]?.toLowerCase() === "next" && offset === 0 ? 7 : offset;
    return { date: isoDay(addDays(now, days)), weekend: false };
  }

  const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  const month = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  const firstDay = text.match(new RegExp(String.raw`\b(\d{1,2})(?:st|nd|rd|th)?\s+${month}\b(?:[,\s]+(20\d{2}))?`, "i"));
  const firstMonth = text.match(new RegExp(String.raw`\b${month}\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:[,\s]+(20\d{2}))?`, "i"));
  const match = firstDay ?? firstMonth;
  if (match) {
    const name = (firstDay ? match[2] : match[1]).toLowerCase().slice(0, 3);
    const day = firstDay ? match[1] : match[2];
    const suffix = `${String(months.indexOf(name) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
    const year = match[3] ?? String(now.getFullYear() + (suffix < today.slice(5) ? 1 : 0));
    return { date: validEventDate(`${year}-${suffix}`), weekend: false };
  }
  return { date: "", weekend: false };
}

function locationFrom(text: string) {
  const words = text.toLowerCase().match(/[a-z]+/g)?.join(" ") ?? "";
  const has = (phrase: string) => ` ${words} `.includes(` ${phrase.toLowerCase()} `);
  const alias = Object.entries(LOCATION_ALIASES).find(([word]) => word !== "bengaluru" && has(word))?.[1];
  const area = alias ?? CITY_AREAS.flatMap(({ areas }) => [...areas])
    .filter((value) => value !== "Remote / Online").find((value) => value.split(" / ").some(has));
  const city = CITIES.find(({ name, slug }) => has(name) || has(slug)) ??
    CITY_AREAS.find(({ areas }) => area && (areas as readonly string[]).includes(area));
  return { city: city?.name ?? "", area };
}

function craftFrom(text: string, context: string) {
  const explicit = text.match(/\b(?:videographers?|videography|video creators?|photographers?|photography|editors?|editing|colou?r grad(?:e|ing)|colou?rists?)\b/i)?.[0].toLowerCase();
  if (explicit?.startsWith("photo")) return DIRECTORY_CATEGORIES[0];
  if (explicit?.startsWith("video")) return DIRECTORY_CATEGORIES[1];
  if (explicit) return DIRECTORY_CATEGORIES[2];
  const directory = categoryBySlug(context.split("/")[1]);
  if (directory) return directory;
  if (/\b(vid(?:eo)?|films?|reels?|camera crew)\b/i.test(text)) return DIRECTORY_CATEGORIES[1];
}

function safePhoto(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password ||
        /(?:^|\.)(?:whatsapp\.com|wa\.me|t\.me)$/i.test(url.hostname)) return null;
    if (url.hostname === "images.unsplash.com" && /^\/photo-\d{13}-[a-f0-9]+$/i.test(url.pathname)) {
      return url.origin + url.pathname + "?auto=format&fit=crop&w=200&q=75";
    }
    const path = decodeURIComponent(url.pathname).replace(
      /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, "",
    );
    if (/\d(?:[ .()+-]*\d){7,}/.test(path)) return null;
    return url.origin + url.pathname;
  } catch {
    return null;
  }
}

export function conciergeSearch(prompt: string, pathname: string, creators: CreatorCardModel[]): ConciergeReply {
  const craft = craftFrom(prompt, pathname);
  const { city, area } = locationFrom(prompt);
  const { min, max } = budgetFrom(prompt);
  const { date, weekend } = dateFrom(prompt);
  const hint = styleHints.find(({ pattern }) => pattern.test(prompt));
  const defaultCraft = craft ?? DIRECTORY_CATEGORIES[0];
  const kind = (category: CategoryDef) => category.mode === "edit" ? hint?.edit ?? "" : hint?.shoot ?? "";
  const budget = min !== undefined && max !== undefined ? `${formatPriceInr(min)}–${formatPriceInr(max)}` :
    max !== undefined ? `Up to ${formatPriceInr(max)}` : min !== undefined ? `From ${formatPriceInr(min)}` : "";
  const notes = displayCity(maskContact(prompt));
  const draft: BriefPrefill = { craft: defaultCraft.slug, city, budget, notes, date, style: kind(defaultCraft) };
  const candidates = creators.flatMap((creator) => {
    if (creator.listing_status !== "published") return [];
    const role = (craft ? [craft] : DIRECTORY_CATEGORIES).find((category) => matchesCategory(creator, category));
    if (!role) return [];
    const place = !city || creator.cities.some((value) => sameCity(value, city));
    const local = !area || creator.sub_regions.some((value) => {
      const region = value.toLowerCase();
      return region === CITY_AREAS.find(({ name }) => sameCity(name, city))?.travelArea.toLowerCase() ||
        area.toLowerCase().split(" / ").some((part) => region.includes(part));
    });
    const categories = role.mode === "edit" ? [...(creator.edit_specialties ?? []), ...creator.categories] : creator.categories;
    const description = (role.mode === "edit" ? [creator.edit_tagline, creator.edit_bio] : [creator.tagline, creator.bio]).join(" ");
    const style = !hint || categories.includes(kind(role)) || hint.pattern.test(description);
    const price = displayPriceForMode(creator, role.mode, kind(role) ? [kind(role)] : undefined, role.medium);
    const within = !budget || Boolean(price && (min === undefined || price >= min) && (max === undefined || price <= max));
    const availableDate = weekend && isBusy(creator.busy_dates, date) ? isoDay(addDays(new Date(`${date}T12:00:00`), 1)) : date;
    const free = !availableDate || (!creator.is_sample && !isBusy(creator.busy_dates, availableDate));
    const fits = place && local && style && within && free;
    const score = Number(place) * 8 + Number(style) * 4 + Number(within) * 2 + Number(local);
    return [{ creator, role, price, place, availableDate, free, fits, score }];
  }).sort((a, b) => Number(b.fits) - Number(a.fits) || b.score - a.score || b.creator.review_count - a.creator.review_count);
  const matches = candidates.filter(({ fits }) => fits);
  const nearby = candidates.filter(({ place, free }) => place && free);
  const closest = nearby.length ? nearby : candidates.filter(({ free }) => free);
  const samples = candidates.filter(({ creator, place }) => creator.is_sample && place);
  const rows = (matches.length ? matches : closest.length ? closest : samples).slice(0, 3);
  const samplesOnly = creators.length > 0 && creators.every(({ is_sample }) => is_sample);
  const recognized = Boolean(craft || city || hint || budget || date || /\b(available|availability|free)\b/i.test(prompt));
  let text = !rows.length ? (samplesOnly ? "I couldn’t find a matching sample profile." : "I couldn’t find any matches. You can still start an enquiry and adjust the details.") :
    matches.length && recognized ? "These profiles match your search." :
    matches.length ? "Here are a few profiles to start with. Add a category, city, budget or date to narrow it down." :
    "These are the closest matches. Check their location, work and starting price.";
  const bookable = rows.filter(({ creator }) => !creator.is_sample);
  if (date && bookable.length) {
    text += bookable.some(({ creator }) => isAvailabilityStale(creator.availability_confirmed_at))
      ? " Some calendars may be out of date. You’ll know they’re free if they accept your enquiry."
      : " These dates look free. You’ll know for sure when they accept your enquiry.";
  }
  if (rows.length && !bookable.length) text += ` ${SAMPLE_ENQUIRY_NOTICE}.`;
  if (budget && rows.length) text += " Prices are package starting prices.";

  return {
    text,
    cards: rows.map(({ creator, role, price, availableDate }) => {
      const name = displayCity(maskContact(creator.full_name));
      const listedCity = creator.cities.find((value) => sameCity(value, city)) ?? creator.cities[0] ?? "";
      const shownCity = CITIES.find(({ name }) => sameCity(name, listedCity))?.name ?? displayCity(maskContact(listedCity));
      return {
        name, photo: safePhoto(coverForMode(creator, role.mode)), craft: role.singular, city: shownCity,
        price: priceLabelFrom(price), href: publicCreatorLink(creator, role.slug),
        isSample: creator.is_sample === true,
        briefHref: creator.is_sample ? undefined : briefStartHref({ ...draft, craft: role.slug, city: city || shownCity, date: availableDate, style: kind(role), creator: creator.id }),
      };
    }),
    action: samplesOnly ? undefined
      : { label: "Start an enquiry", href: briefStartHref(bookable.length && !craft ? { ...draft, craft: bookable[0].role.slug, style: kind(bookable[0].role) } : draft) },
  };
}
