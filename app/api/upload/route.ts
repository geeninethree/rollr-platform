import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { allowUpload, isUploadKind, uploadActor, uploadHandle } from "@/lib/media/creator-upload";
import { ImageError, processImage, type ProcessKind } from "@/lib/media/process";
import { FAST_UPLOAD_TOO_LARGE_MESSAGE, MAX_FAST_PHOTO_BYTES } from "@/lib/media/upload-limits";
import { hashRateKey } from "@/lib/rate-limit";
import { getStorageBackend } from "@/lib/storage-backend";
import { signOnboardingPhoto } from "@/lib/auth-phone";
import { onboardingDemo } from "@/lib/onboarding-demo";

// sharp needs the Node runtime (not Edge / Workers).
export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_FORM_BYTES = MAX_FAST_PHOTO_BYTES + 64 * 1024;

/**
 * Creator image upload: signed-in only → rate limit → sniff real type (JPEG/PNG/WebP/HEIC)
 * → auto-rotate, strip EXIF/GPS, max 2400px, watermark "ROLLR · @handle", WebP q80
 * → original to PRIVATE storage, derivative to PUBLIC storage → returns the public URL.
 */
export async function POST(req: Request) {
  const actor = await uploadActor(req, true);
  if (actor.error) return actor.error;
  const { verified, demo, user } = actor;

  const userKey = user?.id ?? await hashRateKey(verified!.phone);
  if (!(await allowUpload(req, userKey))) {
    return NextResponse.json({ ok: false, error: "Too many uploads. Try again in a bit." }, { status: 429 });
  }

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_FORM_BYTES) {
    return NextResponse.json({ ok: false, error: FAST_UPLOAD_TOO_LARGE_MESSAGE }, { status: 413 });
  }

  let file: File | null = null;
  let kind: ProcessKind = "work";
  try {
    let received = 0;
    const stream = req.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > MAX_FORM_BYTES) throw new ImageError(FAST_UPLOAD_TOO_LARGE_MESSAGE);
        controller.enqueue(chunk);
      },
    }));
    const form = await new Response(stream, { headers: req.headers }).formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
    const k = form.get("kind");
    if (!verified && isUploadKind(k)) kind = k;
  } catch (error) {
    if (error instanceof ImageError) {
      return NextResponse.json({ ok: false, error: FAST_UPLOAD_TOO_LARGE_MESSAGE }, { status: 413 });
    }
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ ok: false, error: "No file received." }, { status: 400 });
  if (file.size > MAX_FAST_PHOTO_BYTES) return NextResponse.json({ ok: false, error: FAST_UPLOAD_TOO_LARGE_MESSAGE }, { status: 413 });

  const backend = demo ? null : getStorageBackend();
  if (!backend && !demo) {
    return NextResponse.json({ ok: false, error: "Uploads aren’t set up yet." }, { status: 503 });
  }

  try {
    const profile = user && !demo ? await uploadHandle(user.id, verified?.phone) : { handle: null };
    if (profile.error) return profile.error;
    const out = await processImage(Buffer.from(await file.arrayBuffer()), { kind, handle: profile.handle });
    const id = crypto.randomUUID();
    const fingerprint = verified ? createHash("sha256").update(out.original).digest("hex") : undefined;
    if (kind !== "avatar" && !out.watermarked) {
      return NextResponse.json({ ok: false, error: "Choose a larger photo so the watermark fits." }, { status: 422 });
    }
    if (demo && verified && fingerprint) {
      const used = Array.from(onboardingDemo.photos.values()).reduce((total, photo) => total + photo.byteLength, 0);
      if (used + out.derivative.length > 64 * 1024 * 1024) {
        return NextResponse.json({ ok: false, error: "Demo photo storage is full." }, { status: 503 });
      }
      const url = `/api/onboarding/photo/${id}`;
      onboardingDemo.photos.set(id, new Uint8Array(out.derivative));
      const proof = await signOnboardingPhoto(verified.phone, url, fingerprint);
      return NextResponse.json({ ok: true, url, proof, fingerprint, watermarked: true });
    }
    if (!backend || !user) throw new Error("Storage unavailable");
    const ext = out.originalMime === "image/jpeg" ? "jpg" : out.originalMime.split("/")[1];
    const originalPath = `${user.id}/${kind}-${id}.${ext}`;
    await backend.putPrivate(originalPath, out.original, out.originalMime);
    try {
      const url = await backend.putPublic(`${user.id}/${kind}-${id}.webp`, out.derivative, "image/webp");
      const proof = verified && fingerprint ? await signOnboardingPhoto(verified.phone, url, fingerprint) : undefined;
      return NextResponse.json({ ok: true, url, proof, fingerprint, width: out.width, height: out.height, watermarked: out.watermarked });
    } catch (error) {
      await backend.removePrivate(originalPath).catch(() => console.warn("[upload] private cleanup failed"));
      throw error;
    }
  } catch (e) {
    if (e instanceof ImageError) return NextResponse.json({ ok: false, error: e.message }, { status: 422 });
    console.warn("[upload] processing or storage failed");
    return NextResponse.json({ ok: false, error: "Upload failed. Please try again." }, { status: 500 });
  }
}
