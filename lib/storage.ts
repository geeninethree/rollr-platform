import { LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES } from "./media/upload-limits";

export type UploadKind = "avatar" | "cover" | "work";

/** For browsers that decode a format in an image element but not in createImageBitmap. */
async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function prepareLargePhoto(file: File, kind: UploadKind): Promise<File | null> {
  const url = URL.createObjectURL(file);
  let bitmap: ImageBitmap | undefined;
  try {
    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file).catch(() => undefined);
    }
    const image = bitmap ?? await loadImage(url);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return null;

    const mime = /png|webp/i.test(file.type) || /\.(png|webp)$/i.test(file.name)
      ? "image/webp"
      : "image/jpeg";
    const longEdge = Math.max(image.width, image.height);
    const firstEdge = kind === "avatar" ? 1200 : 2000;
    for (const edge of [firstEdge, 1000, 640]) {
      const scale = Math.min(1, edge / longEdge);
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.82));
      if (blob?.size && blob.size <= MAX_PHOTO_BYTES) {
        const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
        return new File([blob], `photo.${ext}`, { type: blob.type });
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    bitmap?.close();
    URL.revokeObjectURL(url);
  }
}

export async function uploadCreatorImage(
  file: File,
  kind: UploadKind,
): Promise<{ url: string; error?: never } | { url?: never; error: string; signIn?: boolean }> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    return { error: "Please choose a photo (JPG, PNG, WebP or iPhone HEIC)." };
  }

  try {
    const photo = file.size <= MAX_PHOTO_BYTES ? file : await prepareLargePhoto(file, kind);
    if (!photo) return { error: LARGE_PHOTO_MESSAGE };

    const form = new FormData();
    form.append("file", photo);
    form.append("kind", kind);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    if (res.status === 413) return { error: LARGE_PHOTO_MESSAGE };

    const result: { ok?: boolean; url?: string; error?: string } | null | undefined =
      await res.json().catch(() => undefined);
    if (result === undefined) return { error: LARGE_PHOTO_MESSAGE, signIn: res.status === 401 };
    if (res.ok && result?.ok && typeof result.url === "string" && result.url) {
      return { url: result.url };
    }
    return {
      error: typeof result?.error === "string" && result.error || "Couldn’t upload this photo. Try again.",
      signIn: res.status === 401,
    };
  } catch {
    return { error: "Check your connection and try uploading again." };
  }
}

export const UPLOAD_SIZE_HINT = "JPG, PNG, WebP or iPhone HEIC · about 4 MB";
