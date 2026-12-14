import { r2Backend, r2Configured } from "./r2";
import { supabaseBackend } from "./supabase";

/**
 * Server-side object storage. Two buckets/prefixes:
 *  - public:  watermarked WebP derivatives (served to everyone)
 *  - private: untouched originals (never given a public URL)
 * R2 is the default (free tier, no egress fees); Supabase Storage is the fallback.
 */
export interface StorageBackend {
  name: "r2" | "supabase";
  createSignedUpload(path: string, contentType: string, size: number): Promise<SignedUpload>;
  getPrivate(path: string): Promise<ReadableStream<Uint8Array> | null>;
  putPublic(path: string, body: Buffer, contentType: string): Promise<string>;
  putPrivate(path: string, body: Buffer, contentType: string): Promise<void>;
  removePrivate(path: string): Promise<void>;
}

export type SignedUpload = { url: string; headers: Record<string, string> };

export function getStorageBackend(): StorageBackend | null {
  if (process.env.STORAGE_BACKEND !== "supabase" && r2Configured()) return r2Backend();
  return supabaseBackend();
}
