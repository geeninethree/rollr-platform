import { AwsClient } from "aws4fetch";
import type { StorageBackend } from "./index";

/** Cloudflare R2 over its S3 API. Env: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
 *  R2_PUBLIC_BUCKET, R2_PRIVATE_BUCKET, R2_PUBLIC_BASE_URL (public bucket's r2.dev or custom domain). */
export function r2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_PUBLIC_BUCKET &&
      process.env.R2_PRIVATE_BUCKET &&
      process.env.R2_PRIVATE_BUCKET !== process.env.R2_PUBLIC_BUCKET &&
      process.env.R2_PUBLIC_BASE_URL
  );
}

export function r2Backend(): StorageBackend {
  const client = new AwsClient({
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    service: "s3",
    region: "auto",
  });
  const endpoint = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

  async function put(bucket: string, path: string, body: Buffer, contentType: string, cache: string) {
    const res = await client.fetch(`${endpoint}/${bucket}/${path}`, {
      method: "PUT",
      body: new Uint8Array(body),
      headers: { "content-type": contentType, "cache-control": cache },
    });
    if (!res.ok) throw new Error(`R2 upload failed (${res.status})`);
  }

  return {
    name: "r2",
    async putPublic(path, body, contentType) {
      await put(process.env.R2_PUBLIC_BUCKET!, path, body, contentType, "public, max-age=31536000, immutable");
      return `${process.env.R2_PUBLIC_BASE_URL!.replace(/\/$/, "")}/${path}`;
    },
    async putPrivate(path, body, contentType) {
      await put(process.env.R2_PRIVATE_BUCKET!, path, body, contentType, "private, no-store");
    },
    async removePrivate(path) {
      const res = await client.fetch(`${endpoint}/${process.env.R2_PRIVATE_BUCKET!}/${path}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`R2 cleanup failed (${res.status})`);
    },
  };
}
