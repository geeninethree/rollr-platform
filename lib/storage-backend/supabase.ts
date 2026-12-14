import { getServiceSupabase } from "@/lib/server-supabase";
import type { StorageBackend } from "./index";

/** Fallback: Supabase Storage. Public derivatives go in the existing public "portfolio"
 *  bucket; originals go in a private "originals" bucket (see migration 00025). */
export function supabaseBackend(): StorageBackend | null {
  const svc = getServiceSupabase();
  if (!svc) return null;
  return {
    name: "supabase",
    async putPublic(path, body, contentType) {
      const { error } = await svc.storage.from("portfolio").upload(path, body, {
        contentType,
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) throw new Error(error.message);
      return svc.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
    },
    async putPrivate(path, body, contentType) {
      const { error } = await svc.storage.from("originals").upload(path, body, {
        contentType,
        upsert: false,
      });
      if (error) throw new Error(error.message);
    },
    async removePrivate(path) {
      const { error } = await svc.storage.from("originals").remove([path]);
      if (error) throw new Error(error.message);
    },
  };
}
