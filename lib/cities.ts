export const CITIES = [
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", country: "India", travelArea: "All Mumbai / Travel OK" },
  { slug: "bangalore", name: "Bengaluru", state: "Karnataka", country: "India", travelArea: "All Bengaluru / Travel OK" },
] as const;

export const cityNames = CITIES.map((city) => city.name).join(", ");

/** Bengaluru is the display name. Older saved listings may still say Bangalore. */
export function sameCity(a: string, b: string): boolean {
  const norm = (value: string) => {
    const n = value.trim().toLowerCase();
    return n === "bangalore" || n === "bengaluru" ? "bengaluru" : n;
  };
  return norm(a) === norm(b);
}


export const TICKER_AREAS = [
  "Colaba", "Fort", "Worli", "Lower Parel", "Dadar", "Bandra", "Khar",
  "Santacruz", "Juhu", "Andheri", "Powai", "BKC", "Goregaon", "Malad",
  "Borivali", "Chembur", "Ghatkopar", "Thane", "Vashi", "Navi Mumbai",
];

/**
 * Mumbai / MMR areas — individual suburbs for search + portfolio.
 * (No East/West pairs; northern line explicit.)
 */
const MUMBAI_AREAS = [
  // South & island
  "South Mumbai",
  "Colaba",
  "Fort / CST",
  "Worli / Lower Parel",
  "Dadar / Matunga",
  // Western line
  "Bandra / Khar",
  "Santacruz / Vile Parle",
  "Juhu",
  "Andheri",
  "Goregaon",
  "Malad",
  "Kandivali",
  "Borivali",
  "Dahisar",
  // Northern / extended west
  "Mira Road",
  "Bhayandar",
  "Mira–Bhayandar",
  "Vasai",
  "Virar",
  "Vasai–Virar",
  // Central / east
  "Kurla / Chembur",
  "Ghatkopar",
  "Mulund",
  "Ghatkopar / Mulund",
  "Powai / BKC",
  "Powai",
  "BKC",
  // Thane belt
  "Thane",
  "Kalyan",
  "Dombivli",
  "Kalyan–Dombivli",
  // Navi
  "Navi Mumbai",
  "Vashi",
  "Nerul",
  "Kharghar",
  "Panvel",
  // Destinations
  "Alibaug / Lonavala",
  "Remote / Online",
  CITIES[0].travelArea,
] as const;

const BANGALORE_AREAS = [
  "Indiranagar",
  "Koramangala",
  "HSR Layout",
  "Whitefield",
  "Jayanagar",
  "JP Nagar",
  "Malleswaram",
  "MG Road / Central",
  "Electronic City",
  "Hebbal",
  "Marathahalli",
  "Bellandur",
  "Yelahanka",
  CITIES[1].travelArea,
] as const;

const AREAS_BY_CITY = {
  mumbai: MUMBAI_AREAS,
  bangalore: BANGALORE_AREAS,
};

export const CITY_AREAS = CITIES.map((city) => ({
  ...city,
  areas: AREAS_BY_CITY[city.slug],
}));

export const LOCATIONS: readonly string[] = CITY_AREAS.flatMap(({ areas }) => [...areas]);

export function areasForCities(cities: readonly string[]): string[] {
  const groups = CITY_AREAS.filter(({ name }) => cities.some((city) => sameCity(city, name)));
  return (groups.length ? groups : CITY_AREAS).flatMap(({ areas }) => [...areas]);
}

/** Typeahead aliases → canonical location label */
export const LOCATION_ALIASES: Record<string, string> = {
  kandivali: "Kandivali",
  kandivli: "Kandivali",
  borivali: "Borivali",
  borivli: "Borivali",
  goregaon: "Goregaon",
  malad: "Malad",
  dahisar: "Dahisar",
  mira: "Mira Road",
  "mira road": "Mira Road",
  bhayandar: "Bhayandar",
  bhayander: "Bhayandar",
  andheri: "Andheri",
  juhu: "Juhu",
  bandra: "Bandra / Khar",
  khar: "Bandra / Khar",
  santacruz: "Santacruz / Vile Parle",
  "vile parle": "Santacruz / Vile Parle",
  parle: "Santacruz / Vile Parle",
  ghatkopar: "Ghatkopar",
  mulund: "Mulund",
  powai: "Powai",
  bkc: "BKC",
  thane: "Thane",
  kalyan: "Kalyan",
  dombivli: "Dombivli",
  dombivali: "Dombivli",
  vashi: "Vashi",
  nerul: "Nerul",
  kharghar: "Kharghar",
  panvel: "Panvel",
  navi: "Navi Mumbai",
  "navi mumbai": "Navi Mumbai",
  vasai: "Vasai",
  virar: "Virar",
  worli: "Worli / Lower Parel",
  "lower parel": "Worli / Lower Parel",
  dadar: "Dadar / Matunga",
  matunga: "Dadar / Matunga",
  chembur: "Kurla / Chembur",
  kurla: "Kurla / Chembur",
  colaba: "Colaba",
  alibaug: "Alibaug / Lonavala",
  lonavala: "Alibaug / Lonavala",
  "bengaluru": CITIES[1].travelArea,
  "malleshwaram": "Malleswaram",
};

/** Resolve free-text to best location labels for suggestions */
export function matchLocations(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...LOCATIONS].slice(0, 8);

  const scored = new Map<string, number>();

  const aliasHit = LOCATION_ALIASES[q];
  if (aliasHit) scored.set(aliasHit, 100);

  for (const [alias, canon] of Object.entries(LOCATION_ALIASES)) {
    if (alias.startsWith(q) || alias.includes(q)) {
      scored.set(canon, Math.max(scored.get(canon) ?? 0, 80 - alias.length));
    }
  }

  for (const loc of LOCATIONS) {
    const l = loc.toLowerCase();
    if (l === q) scored.set(loc, 100);
    else if (l.startsWith(q)) scored.set(loc, Math.max(scored.get(loc) ?? 0, 70));
    else if (l.includes(q)) scored.set(loc, Math.max(scored.get(loc) ?? 0, 50));
    else {
      // token match: "kandivali" in "Western..." no; "goregaon" in label
      const tokens = l.split(/[\s/–—,-]+/);
      if (tokens.some((t) => t.startsWith(q) || q.startsWith(t))) {
        scored.set(loc, Math.max(scored.get(loc) ?? 0, 60));
      }
    }
  }

  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label]) => label)
    .slice(0, limit);
}
