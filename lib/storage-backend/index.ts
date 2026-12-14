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
  putPublic(path: string, body: Buffer, contentType: string): Promise<string>;
  putPrivate(path: string, body: Buffer, contentType: string): Promise<void>;
  removePrivate(path: string): Promise<void>;
}

export function getStorageBackend(): StorageBackend | null {
  if (process.env.STORAGE_BACKEND !== "supabase" && r2Configured()) return r2Backend();
  return supabaseBackend();
}
