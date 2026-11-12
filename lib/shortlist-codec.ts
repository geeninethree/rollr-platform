/** Shared (server + client) encoding for /s/<payload>: "h1.h2.h3~2026-12-12". */
const HANDLE = /^[a-z0-9_]{2,40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function encodeShortlist(handles: string[], date?: string) {
  const h = handles.filter((x) => HANDLE.test(x)).slice(0, 5).join(".");
  return date && DATE.test(date) ? `${h}~${date}` : h;
}

export function decodeShortlist(payload: string): { handles: string[]; date?: string } {
  const [h, d] = decodeURIComponent(payload).split("~");
  return {
    handles: (h || "").split(".").filter((x) => HANDLE.test(x)).slice(0, 5),
    date: d && DATE.test(d) ? d : undefined,
  };
}
