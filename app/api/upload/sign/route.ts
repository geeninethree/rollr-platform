import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { allowUpload, isUploadKind, uploadActor, uploadError, uploadHandle } from "@/lib/media/creator-upload";
import { LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES, photoMime } from "@/lib/media/upload-limits";
import { signUploadTicket, uploadPaths, type UploadTicket } from "@/lib/media/upload-ticket";
import { getStorageBackend } from "@/lib/storage-backend";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const actor = await uploadActor(req);
    if (actor.error) return actor.error;
    if (!actor.user) return uploadError("Please sign in first.", 401);
    if (!(await allowUpload(req, actor.user.id))) return uploadError("Too many uploads. Try again in a bit.", 429);

    const body = await req.json().catch(() => null);
    const kind: unknown = body?.kind;
    const size: unknown = body?.size;
    const contentType = photoMime(body?.contentType);
    if (!isUploadKind(kind)) return uploadError("Choose where to use this photo.", 400);
    if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0) {
      return uploadError("Choose a photo that isn’t empty.", 400);
    }
    if (size > MAX_PHOTO_BYTES) return uploadError(LARGE_PHOTO_MESSAGE, 413);
    if (!contentType) return uploadError("Choose a JPG, PNG, WebP or iPhone HEIC photo.", 415);

    if (actor.verified) {
      const profile = await uploadHandle(actor.user.id, actor.verified.phone);
      if (profile.error) return profile.error;
    }
    const backend = getStorageBackend();
    if (!backend) return uploadError("Uploads aren’t set up yet.", 503);
    const ticket: UploadTicket = {
      uploadId: randomUUID(), userId: actor.user.id, onboarding: Boolean(actor.verified),
      kind: actor.verified ? "work" : kind, size, contentType, backend: backend.name,
      expires: Date.now() + 30 * 60_000,
    };
    const token = signUploadTicket(ticket);
    if (!token) return uploadError("Uploads aren’t set up yet.", 503);
    const upload = await backend.createSignedUpload(uploadPaths(ticket).original, contentType, size);
    return NextResponse.json({ ok: true, uploadId: ticket.uploadId, token, upload }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    console.warn("[upload/sign] could not sign upload");
    return uploadError("Couldn’t start this upload. Try again.", 500);
  }
}
