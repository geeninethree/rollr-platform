import { createHmac, timingSafeEqual } from "node:crypto";
import type { StorageBackend } from "@/lib/storage-backend";
import type { ProcessKind } from "./process";
import { PHOTO_EXTENSIONS, type PhotoMime } from "./upload-limits";

export type UploadTicket = {
  uploadId: string;
  userId: string;
  onboarding: boolean;
  backend: StorageBackend["name"];
  kind: ProcessKind;
  size: number;
  contentType: PhotoMime;
  expires: number;
};

export const UPLOAD_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export function uploadPaths(ticket: UploadTicket) {
  const prefix = `${ticket.userId}/${ticket.kind}-${ticket.uploadId}`;
  return { prefix, original: `${prefix}.${PHOTO_EXTENSIONS[ticket.contentType]}` };
}

function signature(payload: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key ? createHmac("sha256", key).update(`rollr/upload:${payload}`).digest("base64url") : null;
}

export function signUploadTicket(ticket: UploadTicket) {
  const payload = Buffer.from(JSON.stringify(ticket)).toString("base64url");
  const sig = signature(payload);
  return sig ? `${payload}.${sig}` : null;
}

export function readUploadTicket(token: unknown): UploadTicket | null {
  if (typeof token !== "string" || token.length > 1024) return null;
  const match = /^([\w-]+)\.([\w-]{43})$/.exec(token);
  if (!match) return null;
  const [, payload, supplied] = match;
  const expected = signature(payload);
  if (!expected || !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))) return null;
  const ticket = JSON.parse(Buffer.from(payload, "base64url").toString()) as UploadTicket;
  return ticket.expires > Date.now() ? ticket : null;
}
