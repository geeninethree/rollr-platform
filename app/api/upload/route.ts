import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { ImageError, processImage, type ProcessKind } from "@/lib/media/process";
import { LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES } from "@/lib/media/upload-limits";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp, getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import { getStorageBackend } from "@/lib/storage-backend";
import { phoneDemoEnabled, readVerifiedPhone, signOnboardingPhoto } from "@/lib/auth-phone";
import { onboardingDemo } from "@/lib/onboarding-demo";
import { onboardingHandle, readOnboardingDraft } from "@/lib/onboarding";

// sharp needs the Node runtime (not Edge / Workers).
export const runtime = "nodejs";
export const maxDuration = 30;

const KINDS = new Set<ProcessKind>(["avatar", "cover", "work"]);
const MAX_FORM_BYTES = MAX_PHOTO_BYTES + 64 * 1024;

/**
 * Creator image upload: signed-in only → rate limit → sniff real type (JPEG/PNG/WebP/HEIC)
 * → auto-rotate, strip EXIF/GPS, max 2400px, watermark "ROLLR · @handle", WebP q80
 * → original to PRIVATE storage, derivative to PUBLIC storage → returns the public URL.
 */
export async function POST(req: Request) {
  const onboarding = req.headers.get("x-rollr-upload") === "onboarding";
  const verified = onboarding ? await readVerifiedPhone(req) : null;
  if (onboarding && !verified) return NextResponse.json({ ok: false, error: "Verify your WhatsApp number." }, { status: 401 });
  const demo = Boolean(verified && phoneDemoEnabled());
  const route = await getRouteSupabase();
  const user = route ? (await route.auth.getUser()).data.user : null;
  if (!user && !demo) return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 });

  const ipKey = await hashRateKey(clientIp(req));
  const userKey = user?.id ?? await hashRateKey(verified!.phone);
  if (!(await limit(`upload:u:${userKey}`, 60, 3600)) || !(await limit(`upload:ip:${ipKey}`, 120, 3600))) {
    return NextResponse.json({ ok: false, error: "Too many uploads. Try again in a bit." }, { status: 429 });
  }

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_FORM_BYTES) {
    return NextResponse.json({ ok: false, error: LARGE_PHOTO_MESSAGE }, { status: 413 });
  }

  let file: File | null = null;
  let kind: ProcessKind = "work";
  try {
    let received = 0;
    const stream = req.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > MAX_FORM_BYTES) throw new ImageError(LARGE_PHOTO_MESSAGE);
        controller.enqueue(chunk);
      },
    }));
    const form = await new Response(stream, { headers: req.headers }).formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
    const k = String(form.get("kind") || "work") as ProcessKind;
    if (!onboarding && KINDS.has(k)) kind = k;
  } catch (error) {
    if (error instanceof ImageError) {
      return NextResponse.json({ ok: false, error: LARGE_PHOTO_MESSAGE }, { status: 413 });
    }
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ ok: false, error: "No file received." }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) return NextResponse.json({ ok: false, error: LARGE_PHOTO_MESSAGE }, { status: 413 });

  const backend = demo ? null : getStorageBackend();
  if (!backend && !demo) {
    return NextResponse.json({ ok: false, error: "Uploads aren’t set up yet." }, { status: 503 });
  }

  // Watermark handle comes from the DB (never from the client), so it can't be spoofed.
  let handle: string | null = null;
  const svc = getServiceSupabase();
  if (verified && svc && user) {
    const { data } = await svc.from("creator_onboarding").select("profile_id, draft")
      .eq("phone", verified.phone).maybeSingle();
    if (data?.profile_id !== user.id) {
      return NextResponse.json({ ok: false, error: "Verify your WhatsApp number again." }, { status: 401 });
    }
    if (data?.draft) handle = onboardingHandle(readOnboardingDraft(data.draft));
  } else if (svc && user) {
    const { data } = await svc
      .from("creator_profiles")
      .select("instagram_handle, handle")
      .eq("profile_id", user.id)
      .maybeSingle();
    const row = data as { instagram_handle?: string | null; handle?: string | null } | null;
    handle = row?.instagram_handle || row?.handle || null;
  }

  try {
    const out = await processImage(Buffer.from(await file.arrayBuffer()), { kind, handle });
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
