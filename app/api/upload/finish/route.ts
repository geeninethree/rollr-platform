import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { signOnboardingPhoto } from "@/lib/auth-phone";
import { allowUpload, uploadActor, uploadError, uploadHandle } from "@/lib/media/creator-upload";
import { ImageError, processImage, sniffImage } from "@/lib/media/process";
import { readUploadTicket, UPLOAD_ID, uploadPaths } from "@/lib/media/upload-ticket";
import { getStorageBackend } from "@/lib/storage-backend";

export const runtime = "nodejs";
export const maxDuration = 30;

async function readOriginal(stream: ReadableStream<Uint8Array>, size: number) {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > size) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return received === size ? Buffer.concat(chunks, received) : null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(req: Request) {
  try {
    const actor = await uploadActor(req);
    if (actor.error) return actor.error;
    if (!actor.user) return uploadError("Please sign in first.", 401);

    const body = await req.json().catch(() => null);
    const ticket = readUploadTicket(body?.token);
    if (!ticket || typeof body?.uploadId !== "string" || !UPLOAD_ID.test(body.uploadId) ||
      ticket.uploadId !== body.uploadId || ticket.userId !== actor.user.id ||
      ticket.onboarding !== Boolean(actor.verified)) {
      return uploadError("Start this upload again.", 403);
    }
    if (!(await allowUpload(req, actor.user.id, "finish"))) return uploadError("Too many uploads. Try again in a bit.", 429);

    const backend = getStorageBackend();
    if (!backend || backend.name !== ticket.backend) return uploadError("Start this upload again.", 503);
    const profile = await uploadHandle(actor.user.id, actor.verified?.phone);
    if (profile.error) return profile.error;

    const paths = uploadPaths(ticket);
    const stream = await backend.getPrivate(paths.original);
    if (!stream) return uploadError("Photo didn’t reach storage. Try again.", 409);
    const original = await readOriginal(stream, ticket.size);
    if (!original) return uploadError("Photo size changed during upload. Try again.", 422);
    if (sniffImage(original) !== ticket.contentType) return uploadError("The file type doesn’t match. Choose another photo.", 422);

    const out = await processImage(original, { kind: ticket.kind, handle: profile.handle });
    if (ticket.kind !== "avatar" && !out.watermarked) return uploadError("Choose a larger photo so the watermark fits.", 422);
    const version = createHash("sha256").update(out.derivative).digest("hex");
    const url = await backend.putPublic(`${paths.prefix}-${version}.webp`, out.derivative, "image/webp");
    const fingerprint = actor.verified ? createHash("sha256").update(original).digest("hex") : undefined;
    const proof = actor.verified && fingerprint ? await signOnboardingPhoto(actor.verified.phone, url, fingerprint) : undefined;
    return NextResponse.json({ ok: true, url, proof, fingerprint, width: out.width, height: out.height, watermarked: out.watermarked });
  } catch (error) {
    if (error instanceof ImageError) return uploadError(error.message, 422);
    console.warn("[upload/finish] processing or storage failed");
    return uploadError("Couldn’t finish this upload. Try again.", 500);
  }
}
