import { NextResponse } from "next/server";
import { ImageError, processImage, type ProcessKind } from "@/lib/media/process";
import { LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES } from "@/lib/media/upload-limits";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp, getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import { getStorageBackend } from "@/lib/storage-backend";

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
  const route = await getRouteSupabase();
  const user = route ? (await route.auth.getUser()).data.user : null;
  if (!user) return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 });

  const ipKey = await hashRateKey(clientIp(req));
  if (!(await limit(`upload:u:${user.id}`, 60, 3600)) || !(await limit(`upload:ip:${ipKey}`, 120, 3600))) {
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
    if (KINDS.has(k)) kind = k;
  } catch (error) {
    if (error instanceof ImageError) {
      return NextResponse.json({ ok: false, error: LARGE_PHOTO_MESSAGE }, { status: 413 });
    }
    return NextResponse.json({ ok: false, error: "Bad upload." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ ok: false, error: "No file received." }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) return NextResponse.json({ ok: false, error: LARGE_PHOTO_MESSAGE }, { status: 413 });

  const backend = getStorageBackend();
  if (!backend) {
    return NextResponse.json({ ok: false, error: "Uploads aren’t set up yet." }, { status: 503 });
  }

  // Watermark handle comes from the DB (never from the client), so it can't be spoofed.
  let handle: string | null = null;
  const svc = getServiceSupabase();
  if (svc) {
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
    const ext = out.originalMime === "image/jpeg" ? "jpg" : out.originalMime.split("/")[1];
    const originalPath = `${user.id}/${kind}-${id}.${ext}`;
    await backend.putPrivate(originalPath, out.original, out.originalMime);
    try {
      const url = await backend.putPublic(`${user.id}/${kind}-${id}.webp`, out.derivative, "image/webp");
      return NextResponse.json({ ok: true, url, width: out.width, height: out.height, watermarked: out.watermarked });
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
