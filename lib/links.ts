/**
 * Instagram handle OR website is mandatory to publish.
 * Validation is format-only (we don't call Instagram).
 */
const IG_HANDLE = /^[a-zA-Z0-9._]{1,30}$/;

/** Accepts "@name", "name", "instagram.com/name", full URLs. Returns bare handle or null. */
export function parseInstagram(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let t = raw.trim();
  if (!t) return null;
  const m = t.match(/(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#\s]+)/i);
  if (m) t = m[1];
  t = t.replace(/^@/, "").replace(/\/$/, "");
  if (!IG_HANDLE.test(t) || t.startsWith(".") || t.endsWith(".") || t.includes("..")) {
    return null;
  }
  return t.toLowerCase();
}

export function instagramUrl(handle: string) {
  return `https://instagram.com/${handle}`;
}

/** http(s) URL with a dotted hostname. Returns normalised URL or null. */
export function parseWebsite(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const t = raw.trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return null;
    if (/(^|\.)instagram\.com$/i.test(u.hostname)) return null; // that's the IG field
    return u.toString();
  } catch {
    return null;
  }
}

export function hasPublicPresence(input: {
  instagram?: string | null;
  website?: string | null;
}) {
  return Boolean(parseInstagram(input.instagram) || parseWebsite(input.website));
}

/** An Instagram post or reel can be a work sample even though it's not a website. */
export function parseWorkLink(raw: string | null | undefined): string | null {
  const website = parseWebsite(raw);
  if (website || !raw?.trim()) return website;
  try {
    const value = raw.trim();
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (url.username || url.password || !/^(?:(?:www|m)\.)?instagram\.com$/i.test(url.hostname)) return null;
    const post = url.pathname.match(/^\/(p|reels?|tv)\/([a-zA-Z0-9_-]+)\/?$/i);
    if (!post) return null;
    return `https://instagram.com/${post[1] === "reels" ? "reel" : post[1]}/${post[2]}/`;
  } catch {
    return null;
  }
}

/** Full event gallery link (Pixieset, Google Drive, Pic-Time, YouTube, Vimeo…). */
export function parseGalleryLink(raw: string | null | undefined): string | null {
  return parseWebsite(raw);
}
