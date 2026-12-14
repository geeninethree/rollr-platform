import { ImageResponse } from "next/og";
import type { CreatorCardModel } from "@/lib/types";
import { shootMediaOf } from "@/lib/categories";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { coverForMode } from "@/lib/portfolio";

let fonts: { name: string; data: ArrayBuffer; weight: 500 | 900; style: "normal" }[] | null = null;
async function loadFonts() {
  if (fonts) return fonts;
  const [black, mono] = await Promise.all([
    fetch(new URL("../assets/og/ArchivoBlack-Regular.ttf", import.meta.url)).then((response) => response.arrayBuffer()),
    fetch(new URL("../assets/og/JetBrainsMono-Medium.ttf", import.meta.url)).then((response) => response.arrayBuffer()),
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
    area: c.sub_regions.slice(0, 2).join(" · ") || c.cities.join(", "),
    price: price > 0 ? `Starts from ${formatPriceInr(price).replace("₹", "Rs ")}` : "Price on request",
    hero,
    handle: c.handle ?? c.id,
  };
}

const INK = "#0b0b0a";
const PAPER = "#efebe3";
const AMBER = "#ffb000";

/** Local fonts and typography only: previews never depend on remote images. */
export async function contactSheetOgImage(title: string, subtitle: string, footer: string) {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 56, background: INK, color: PAPER, border: "2px solid #2a2621" }}>
      <div style={{ fontFamily: "Mono", fontSize: 24, color: AMBER }}>ROLLR</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontFamily: "Archivo", fontSize: 80, lineHeight: 1, textTransform: "uppercase" }}>{title}</div>
        <div style={{ fontFamily: "Mono", fontSize: 26, marginTop: 24 }}>{subtitle}</div>
      </div>
      <div style={{ fontFamily: "Mono", fontSize: 28, color: AMBER, borderTop: "1px solid #2a2621", paddingTop: 24 }}>{footer}</div>
    </div>,
    { width: 1200, height: 630, fonts: await loadFonts() }
  );
}

export async function creatorOgImage(c: CreatorCardModel) {
  const f = facts(c);
  return contactSheetOgImage(c.full_name, `${f.role} / ${f.area}`, f.price);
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
