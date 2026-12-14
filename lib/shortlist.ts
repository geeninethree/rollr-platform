"use client";

/**
 * Family shortlist: hearts saved on this device (no login), shared as a
 * stateless link /s/<payload>. The payload only holds public handles and an
 * optional date — nothing private — so no table or account is needed.
 */
import { shortlistDate, shortlistHandles, SHORTLIST_MAX } from "@/lib/shortlist-codec";
const KEY = "rollr.shortlist.v1";
export const SHORTLIST_CHANGED = "rollr:shortlist";

export type Shortlist = { handles: string[]; date?: string };

export function readShortlist(): Shortlist {
  if (typeof window === "undefined") return { handles: [] };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { handles: shortlistHandles(v?.handles), date: shortlistDate(v?.date) };
  } catch {
    return { handles: [] };
  }
}

function write(s: Shortlist) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(SHORTLIST_CHANGED));
    return true;
  } catch {
    return false;
  }
}

export function toggleShortlist(handle: string): "saved" | "full" | "unavailable" {
  const s = readShortlist();
  if (s.handles.includes(handle)) {
    return write({ ...s, handles: s.handles.filter((h) => h !== handle) }) ? "saved" : "unavailable";
  }
  if (s.handles.length >= SHORTLIST_MAX) return "full";
  return write({ ...s, handles: [...s.handles, handle] }) ? "saved" : "unavailable";
}

export function setShortlistDate(date: string) {
  write({ ...readShortlist(), date: date || undefined });
}

export function clearShortlist() {
  write({ handles: [] });
}

export { encodeShortlist, decodeShortlist, SHORTLIST_MAX } from "@/lib/shortlist-codec";
