export const MAX_PHOTO_BYTES = 40_000_000;
export const DIRECT_UPLOAD_BYTES = 3_000_000;
// Leave room for multipart fields and headers under Vercel's 4.5 MB body limit.
export const MAX_FAST_PHOTO_BYTES = 4_000_000;
export const LARGE_PHOTO_MESSAGE = "Choose a photo up to 40 MB.";
export const FAST_UPLOAD_TOO_LARGE_MESSAGE = "This photo is too large for a quick upload. Try again.";

export const PHOTO_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
} as const;

export type PhotoMime = keyof typeof PHOTO_EXTENSIONS;

export function photoMime(value: unknown): PhotoMime | null {
  if (value === "image/heif") return "image/heic";
  return typeof value === "string" && Object.hasOwn(PHOTO_EXTENSIONS, value) ? value as PhotoMime : null;
}
