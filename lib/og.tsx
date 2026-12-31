import { SAMPLE_PROFILE_LABEL } from "@/lib/sample-profile";
import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import type { CreatorCardModel } from "@/lib/types";
import { shootMediaOf } from "@/lib/categories";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { coverForMode } from "@/lib/portfolio";

let fonts: { name: string; data: ArrayBuffer; weight: 500 | 900; style: "normal" }[] | null = null;
async function loadFonts() {
  if (fonts) return fonts;
  const [black, mono] = await Promise.all([
    readFile("assets/og/ArchivoBlack-Regular.ttf").then((buffer) => Uint8Array.from(buffer).buffer),
    readFile("assets/og/JetBrainsMono-Medium.ttf").then((buffer) => Uint8Array.from(buffer).buffer),
  ]);
  fonts = [
    { name: "Archivo", data: black, weight: 900, style: "normal" },
    { name: "Mono", data: mono, weight: 500, style: "normal" },
  ];
  return fonts;
}

function facts(c: CreatorCardModel) {
  const mode = hasService(c, "shoot") ? "shoot" : "edit";
  const media = shootMediaOf(c);
  const role =
    mode === "edit"
      ? "Editor"
      : [media.includes("photo") && "Photographer", media.includes("video") && "Videographer"].filter(Boolean).join(" & ");
  const price = displayPriceForMode(c, mode);
  // OG renderers can't read WebP reliably; ask Unsplash/Supabase for JPEG where possible.
  return {
    role,
    area: c.sub_regions.slice(0, 2).join(" · ") || c.cities.join(", "),
    price: price > 0 ? `Starts from ${formatPriceInr(price).replace("₹", "Rs ")}` : "Price on request",
  };
}

const INK = "#0b0b0a";
const PAPER = "#efebe3";
const AMBER = "#ffb000";

/** Local fonts and typography only: previews never depend on remote images. */
export async function contactSheetOgImage(title: string, subtitle: string, footer: string | string[]) {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 56, background: INK, color: PAPER, border: "2px solid #2a2621" }}>
      <div style={{ fontFamily: "Mono", fontSize: 24, color: AMBER }}>ROLLR</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontFamily: "Archivo", fontSize: 80, lineHeight: 1, textTransform: "uppercase" }}>{title}</div>
        <div style={{ fontFamily: "Mono", fontSize: 26, marginTop: 24 }}>{subtitle}</div>
      </div>
      <div style={{ fontFamily: "Mono", fontSize: 28, color: AMBER, borderTop: "1px solid #2a2621", paddingTop: 24, display: "flex", flexDirection: "column", gap: 8 }}>
        {(typeof footer === "string" ? [footer] : footer).map((line) => <div key={line}>{line}</div>)}
      </div>
    </div>,
    { width: 1200, height: 630, fonts: await loadFonts() }
  );
}

export async function creatorOgImage(c: CreatorCardModel) {
  const f = facts(c);
  return contactSheetOgImage(c.full_name, `${f.role} / ${f.area}`, c.is_sample ? [SAMPLE_PROFILE_LABEL, f.price] : f.price);
}

async function storyPhoto(src: string, convertWebp?: (source: Uint8Array) => Promise<string>) {
  try {
    const url = new URL(src);
    const r2 = process.env.R2_PUBLIC_BASE_URL;
    const allowed = url.hostname === "images.unsplash.com"
      || (url.hostname.endsWith(".supabase.co") && url.pathname.startsWith("/storage/v1/object/public/"))
      || (r2 && url.origin === new URL(r2).origin);
    if (!allowed || url.protocol !== "https:" || url.port || url.username || url.password) return null;
    if (url.hostname === "images.unsplash.com") {
      url.searchParams.delete("auto");
      url.searchParams.set("fm", "jpg");
      url.searchParams.set("w", "1080");
    }
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(3000) });
    const mime = response.headers.get("content-type");
    if (!response.ok || !response.body || (mime !== "image/jpeg" && mime !== "image/png" && !(mime === "image/webp" && convertWebp))) {
      await response.body?.cancel();
      return null;
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 4 * 1024 * 1024) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    if (mime === "image/webp" && convertWebp) return await convertWebp(bytes);
    let binary = "";
    for (let index = 0; index < bytes.length; index += 8192) {
      binary += String.fromCharCode(...Array.from(bytes.subarray(index, index + 8192)));
    }
    return `data:${mime};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

/** 1080×1920 Instagram story image. */
export async function creatorStoryImage(c: CreatorCardModel, url: string, options?: {
  fonts?: NonNullable<typeof fonts>;
  hero?: string;
  convertWebp?: (source: Uint8Array) => Promise<string>;
}) {
  const f = facts(c);
  const hero = options?.hero ?? await storyPhoto(coverForMode(c, hasService(c, "shoot") ? "shoot" : "edit"), options?.convertWebp);
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: INK, color: PAPER }}>
        {hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hero} alt="" width={1080} height={1240} style={{ width: 1080, height: 1240, objectFit: "cover" }} />
        ) : <div style={{ display: "flex", padding: 72, fontFamily: "Mono", fontSize: 36, color: AMBER }}>ROLLR</div>}
        <div style={{ display: "flex", flexDirection: "column", padding: 72, flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 32, color: AMBER, textTransform: "uppercase" }}>{c.is_sample ? `${SAMPLE_PROFILE_LABEL} · ` : ""}{f.role} · {f.area}</div>
            <div style={{ display: "flex", fontFamily: "Archivo", fontSize: 120, lineHeight: 0.9, textTransform: "uppercase", marginTop: 16 }}>{c.full_name}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", background: AMBER, color: INK, fontFamily: "Mono", fontSize: 36, padding: "16px 24px" }}>{f.price}</div>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 30, opacity: 0.8 }}>{url.replace(/^https?:\/\//, "")}</div>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: options?.fonts ?? await loadFonts() }
  );
}
