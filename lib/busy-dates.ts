/** Busy dates: creators tap days they're booked. Dates only, no details. */

export function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function isBusy(busy: string[] | undefined, day: string) {
  return Boolean(busy?.includes(day));
}

/** The coming Saturday and Sunday (today counts if it's the weekend). */
export function thisWeekend(now = new Date()): [string, string] {
  const dow = now.getDay(); // 0 Sun … 6 Sat
  const sat = dow === 0 ? addDays(now, -1) : addDays(now, 6 - dow);
  const sun = addDays(sat, 1);
  if (dow === 0) return [isoDay(now), isoDay(now)];
  return [isoDay(sat), isoDay(sun)];
}

export type WeekendFree = "both" | "sat" | "sun" | null;

export function freeThisWeekend(busy: string[] | undefined, now = new Date()): WeekendFree {
  const [sat, sun] = thisWeekend(now);
  const a = !isBusy(busy, sat);
  const b = !isBusy(busy, sun);
  if (a && b) return "both";
  if (a) return "sat";
  if (b) return "sun";
  return null;
}

export function weekendLabel(f: WeekendFree) {
  return f === "both" ? "Free this weekend" : f === "sat" ? "Free Saturday" : f === "sun" ? "Free Sunday" : "Booked this weekend";
}

/** Next N free days starting tomorrow, optionally weekends only. */
export function nextFreeDays(
  busy: string[] | undefined,
  n = 3,
  opts: { weekendsOnly?: boolean; from?: Date; horizon?: number } = {}
) {
  const from = opts.from ?? new Date();
  const out: string[] = [];
  for (let i = 1; i <= (opts.horizon ?? 90) && out.length < n; i++) {
    const d = addDays(from, i);
    if (opts.weekendsOnly && d.getDay() !== 0 && d.getDay() !== 6) continue;
    const k = isoDay(d);
    if (!isBusy(busy, k)) out.push(k);
  }
  return out;
}

export function shortDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
