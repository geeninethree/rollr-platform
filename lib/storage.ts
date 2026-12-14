import {
  DIRECT_UPLOAD_BYTES, FAST_UPLOAD_TOO_LARGE_MESSAGE, LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES, photoMime,
} from "./media/upload-limits";
import type { SignedUpload } from "./storage-backend";

export type UploadKind = "avatar" | "cover" | "work";

const INVALID_PHOTO = "Choose a JPG, PNG, WebP or iPhone HEIC photo.";
const UPLOAD_FAILED = "Couldn’t upload this photo. Try again.";

function sendPhoto(
  method: "POST" | "PUT",
  url: string,
  body: File | FormData,
  headers: Record<string, string>,
  progress?: (fraction: number) => void,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = method === "PUT" ? 240_000 : 90_000;
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    if (progress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) progress(event.loaded / event.total);
      };
    }
    xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText });
    xhr.onerror = () => reject(new Error("Upload connection lost"));
    xhr.onabort = xhr.onerror;
    xhr.ontimeout = xhr.onerror;
    xhr.send(body);
  });
}

export async function uploadCreatorImage(
  file: File,
  kind: UploadKind,
  options?: { onboarding?: boolean; onProgress?: (fraction: number) => void },
): Promise<{ url: string; proof?: string; fingerprint?: string; error?: never } | { url?: never; error: string; signIn?: boolean }> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const typeByExtension = extension === "jpg" ? "image/jpeg" : `image/${extension}`;
  const contentType = photoMime(file.type) ?? (
    !file.type || file.type === "application/octet-stream" ? photoMime(typeByExtension) : null
  );
  if (!contentType) return { error: INVALID_PHOTO };
  if (!file.size) return { error: "That file is empty." };
  if (file.size > MAX_PHOTO_BYTES) return { error: LARGE_PHOTO_MESSAGE };

  const progress = options?.onProgress;
  const headers: Record<string, string> = options?.onboarding ? { "x-rollr-upload": "onboarding" } : {};
  const jsonPost = (url: string, body: object) => fetch(url, {
    method: "POST", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const errorResult = async (response: Response, fallback = UPLOAD_FAILED) => {
    const result = await response.json().catch(() => null);
    return { error: typeof result?.error === "string" && result.error || fallback, signIn: response.status === 401 };
  };

  try {
    const direct = file.size >= DIRECT_UPLOAD_BYTES;
    let response: Response;
    if (direct) {
      const signed = await jsonPost("/api/upload/sign", { kind, contentType, size: file.size });
      if (!signed.ok) return errorResult(signed, signed.status === 413 ? LARGE_PHOTO_MESSAGE : UPLOAD_FAILED);
      const { uploadId, token, upload } = await signed.json() as { uploadId: string; token: string; upload: SignedUpload };

      const put = () => sendPhoto("PUT", upload.url, file, upload.headers, progress).catch(() => null);
      let sent = await put();
      if (!sent || sent.status < 200 || sent.status >= 300) {
        progress?.(0);
        sent = await put();
      }
      if (sent?.status === 413) return { error: LARGE_PHOTO_MESSAGE };
      if (sent && sent.status >= 200 && sent.status < 300) progress?.(1);
      // A dropped response can hide a committed PUT. Finish checks the stored original.
      response = await jsonPost("/api/upload/finish", { uploadId, token });
    } else {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", kind);
      if (progress) {
        const sent = await sendPhoto("POST", "/api/upload", form, headers, progress);
        response = new Response(sent.body, { status: sent.status });
      } else {
        response = await fetch("/api/upload", { method: "POST", body: form, headers });
      }
      if (response.status === 413) return { error: FAST_UPLOAD_TOO_LARGE_MESSAGE };
    }

    if (!response.ok) return errorResult(response);
    const result = await response.json().catch(() => null);
    if (!result?.ok || typeof result.url !== "string" || !result.url) return { error: UPLOAD_FAILED };
    progress?.(1);
    return typeof result.proof === "string" && typeof result.fingerprint === "string"
      ? { url: result.url, proof: result.proof, fingerprint: result.fingerprint } : { url: result.url };
  } catch {
    return { error: "Check your connection and try uploading again." };
  }
}

export const UPLOAD_SIZE_HINT = "JPG, PNG, WebP or iPhone HEIC · up to 40 MB";
