import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { CreatorCardModel } from "@/lib/types";
import { shootMediaOf } from "@/lib/categories";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { coverForMode } from "@/lib/portfolio";

let fonts: { name: string; data: Buffer; weight: 400 | 500 | 900; style: "normal" }[] | null = null;
async function loadFonts() {
  if (fonts) return fonts;
  const dir = path.join(process.cwd(), "assets/og");
  const [black, mono] = await Promise.all([
    readFile(path.join(dir, "ArchivoBlack-Regular.ttf")),
    readFile(path.join(dir, "JetBrainsMono-Medium.ttf")),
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
  const hero = coverForMode(c, mode).replace("auto=format", "fm=jpg");
  return {
    role,
    area: c.sub_regions.slice(0, 2).join(" · ") || "Mumbai",
    price: price > 0 ? `Starts from ${formatPriceInr(price).replace("₹", "Rs ")}` : "Price on request",
    hero,
    handle: c.handle ?? c.id,
  };
}

const INK = "#0b0b0a";
const PAPER = "#efebe3";
const AMBER = "#ffb000";

/** 1200×630 link preview (WhatsApp, iMessage, X, LinkedIn). */
export async function creatorOgImage(c: CreatorCardModel) {
  const f = facts(c);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: INK, color: PAPER }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, padding: 56 }}>
          <div style={{ display: "flex", fontFamily: "Mono", fontSize: 22, color: AMBER, letterSpacing: 4 }}>ROLLR · MUMBAI</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 24, color: AMBER, textTransform: "uppercase" }}>{f.role}</div>
            <div style={{ display: "flex", fontFamily: "Archivo", fontSize: 84, lineHeight: 0.92, textTransform: "uppercase", marginTop: 12 }}>
              {c.full_name}
            </div>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 24, marginTop: 20, opacity: 0.75 }}>{f.area}</div>
          </div>
          <div style={{ display: "flex", alignSelf: "flex-start", background: AMBER, color: INK, fontFamily: "Mono", fontSize: 28, padding: "12px 20px" }}>
            {f.price}
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.hero} alt="" width={640} height={630} style={{ width: 640, height: 630, objectFit: "cover" }} />
          <div style={{ position: "absolute", bottom: 20, left: 24, display: "flex", fontFamily: "Mono", fontSize: 18, background: "rgba(11,11,10,0.6)", padding: "4px 8px", color: PAPER, opacity: 0.85 }}>
            rollr · @{f.handle}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts() }
  );
}

/** 1080×1920 Instagram story image. */
export async function creatorStoryImage(c: CreatorCardModel, url: string) {
  const f = facts(c);
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: INK, color: PAPER }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.hero} alt="" width={1080} height={1240} style={{ width: 1080, height: 1240, objectFit: "cover" }} />
        <div style={{ display: "flex", flexDirection: "column", padding: 72, flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 32, color: AMBER, textTransform: "uppercase" }}>{f.role} · {f.area}</div>
            <div style={{ display: "flex", fontFamily: "Archivo", fontSize: 120, lineHeight: 0.9, textTransform: "uppercase", marginTop: 16 }}>{c.full_name}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", background: AMBER, color: INK, fontFamily: "Mono", fontSize: 36, padding: "16px 24px" }}>{f.price}</div>
            <div style={{ display: "flex", fontFamily: "Mono", fontSize: 30, opacity: 0.8 }}>{url.replace(/^https?:\/\//, "")}</div>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: await loadFonts() }
  );
}
