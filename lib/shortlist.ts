"use client";

/**
 * Family shortlist: hearts saved on this device (no login), shared as a
 * stateless link /s/<payload>. The payload only holds public handles and an
 * optional date — nothing private — so no table or account is needed.
 */
export const SHORTLIST_MAX = 5;
const KEY = "rollr.shortlist.v1";
export const SHORTLIST_CHANGED = "rollr:shortlist";

export type Shortlist = { handles: string[]; date?: string };

export function readShortlist(): Shortlist {
  if (typeof window === "undefined") return { handles: [] };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { handles: Array.isArray(v.handles) ? v.handles.slice(0, SHORTLIST_MAX) : [], date: v.date };
  } catch {
    return { handles: [] };
  }
}

function write(s: Shortlist) {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event(SHORTLIST_CHANGED));
}

/** Returns false when the list is full. */
export function toggleShortlist(handle: string): boolean {
  const s = readShortlist();
  if (s.handles.includes(handle)) {
    write({ ...s, handles: s.handles.filter((h) => h !== handle) });
    return true;
  }
  if (s.handles.length >= SHORTLIST_MAX) return false;
  write({ ...s, handles: [...s.handles, handle] });
  return true;
}

export function setShortlistDate(date: string) {
  write({ ...readShortlist(), date: date || undefined });
}

export function clearShortlist() {
  write({ handles: [] });
}

export { encodeShortlist, decodeShortlist } from "@/lib/shortlist-codec";
