/** Shared (server + client) encoding for /s/<payload>: "h1.h2.h3~2026-12-12". */
export const SHORTLIST_MAX = 5;
const HANDLE = /^(?:[a-z0-9_]{2,40}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

export function shortlistHandles(handles: unknown): string[] {
  if (!Array.isArray(handles)) return [];
  return Array.from(new Set(handles.filter((h): h is string => typeof h === "string" && HANDLE.test(h)))).slice(0, SHORTLIST_MAX);
}

export function shortlistDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : undefined;
}

export function encodeShortlist(handles: string[], date?: string) {
  const h = shortlistHandles(handles).join(".");
  return shortlistDate(date) ? `${h}~${date}` : h;
}

export function decodeShortlist(payload: string): { handles: string[]; date?: string } {
  // The route parameter is already percent-decoded by Next.
  const [h, d] = payload.split("~");
  return {
    handles: shortlistHandles(h.split(".")),
    date: shortlistDate(d),
  };
}
