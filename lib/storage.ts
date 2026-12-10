import type { SupabaseClient } from "@supabase/supabase-js";
import {
  humanizeUploadError,
  kindLabel,
  maxMbForKind,
} from "@/lib/user-messages";

export type UploadKind = "avatar" | "cover" | "work";

const MAX_BYTES: Record<UploadKind, number> = {
  avatar: 5 * 1024 * 1024,
  cover: 8 * 1024 * 1024,
  work: 10 * 1024 * 1024,
};

/** Longest edge after client compress (keeps quality, cuts phone multi‑MB files). */
const MAX_EDGE: Record<UploadKind, number> = {
  avatar: 1200,
  cover: 2000,
  work: 2000,
};

function isHeic(file: File): boolean {
  const t = (file.type || "").toLowerCase();
  const n = file.name.toLowerCase();
  return (
    t.includes("heic") ||
    t.includes("heif") ||
    n.endsWith(".heic") ||
    n.endsWith(".heif")
  );
}

/**
 * Shrink large phone photos before upload. Skips GIF (animation) and tiny files.
 */
async function prepareImageFile(file: File, kind: UploadKind): Promise<File> {
  if (typeof window === "undefined") return file;
  if (file.type === "image/gif") return file;
  if (file.size < 900 * 1024) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const maxEdge = MAX_EDGE[kind];
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();

    const quality = kind === "avatar" ? 0.85 : 0.82;
    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
    );
    if (!blob || blob.size >= file.size) return file;

    const base = file.name.replace(/\.[^.]+$/, "") || kind;
    return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/**
 * Upload an image through the server pipeline. Returns the public (watermarked) URL.
 * `supabase`/`userId` are kept so existing callers don't change; the server uses the session.
 */
export async function uploadCreatorImage(
  _supabase: SupabaseClient,
  _userId: string,
  file: File,
  kind: UploadKind
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    return { error: "Please choose a photo (JPG, PNG, WebP or iPhone HEIC)." };
  }

  let toUpload = file;
  try {
    toUpload = await prepareImageFile(file, kind);
  } catch {
    toUpload = file;
  }

  if (!isHeic(toUpload) && toUpload.size > MAX_BYTES[kind]) {
    const mb = maxMbForKind(kind);
    return {
      error: `This ${kindLabel(kind)} is too large (max ${mb} MB). Try a smaller photo or compress it first.`,
    };
  }

  // Server pipeline (/api/upload): auto-rotate, strip GPS, resize, watermark, WebP,
  // original kept private. The browser never sees the original again.
  try {
    const form = new FormData();
    form.append("file", toUpload);
    form.append("kind", kind);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const json = (await res.json().catch(() => null)) as
      | { ok: boolean; url?: string; error?: string }
      | null;
    if (!res.ok || !json?.ok || !json.url) {
      return { error: json?.error || humanizeUploadError("Upload failed", kind) };
    }
    return { url: json.url };
  } catch {
    return { error: humanizeUploadError("Network error", kind) };
  }
}

export function uploadSizeHint(kind: UploadKind): string {
  return `JPG, PNG, WebP or iPhone HEIC · max ${maxMbForKind(kind)} MB`;
}
