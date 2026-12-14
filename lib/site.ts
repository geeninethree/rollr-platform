const DEFAULT_ORIGIN = "https://rollr.in";

export function siteOrigin() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_ORIGIN);
    return ["http:", "https:"].includes(url.protocol) ? url.origin : DEFAULT_ORIGIN;
  } catch {
    return DEFAULT_ORIGIN;
  }
}
