import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES } from "./upload-limits";

export type ProcessKind = "avatar" | "cover" | "work";

export const MAX_LONG_EDGE = 2400;
const AVATAR_EDGE = 1200;
const WEBP_QUALITY = 80;
const MAX_INPUT_PIXELS = 120_000_000;
const WATERMARK_FONT = join(process.cwd(), "assets/og/JetBrainsMono-Medium.ttf");

/** Visible mark settings live here, not scattered in the code. */
export const WATERMARK = {
  /** Mark text width as a share of the image width. */
  widthRatio: 0.22,
  opacity: 55,
  marginRatio: 0.025,
};

const SIGNATURES: { test: (b: Buffer) => boolean; mime: string }[] = [
  { test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, mime: "image/jpeg" },
  { test: (b) => b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a", mime: "image/png" },
  {
    test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
    mime: "image/webp",
  },
  {
    test: (b) =>
      b.subarray(4, 8).toString() === "ftyp" &&
      /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(b.subarray(8, 12).toString()),
    mime: "image/heic",
  },
];

/** Sniff the real type from bytes (never trust file name or browser MIME). */
export function sniffImage(buf: Buffer): string | null {
  return SIGNATURES.find((s) => s.test(buf))?.mime ?? null;
}

async function heicToJpeg(buf: Buffer): Promise<Buffer> {
  // sharp's prebuilt libheif can't decode HEVC (patents), so use the JS decoder.
  const convert = ((await import("heic-convert")) as unknown as { default: unknown }).default as (o: {
    buffer: Buffer | Uint8Array;
    format: "JPEG" | "PNG";
    quality?: number;
  }) => Promise<ArrayBuffer | Uint8Array>;
  const out = await convert({ buffer: buf, format: "JPEG", quality: 0.92 });
  return Buffer.from(out as ArrayBuffer);
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Render with the bundled font directly, so no installed fonts are needed. */
async function watermarkLayers(width: number, height: number, label: string): Promise<OverlayOptions[]> {
  const fontSize = Math.max(12, Math.round((width * WATERMARK.widthRatio) / Math.max(10, label.length * 0.62)));
  const margin = Math.max(1, Math.round(Math.min(width, height) * WATERMARK.marginRatio));
  const availableWidth = width - 2 * margin;
  const availableHeight = height - 2 * margin;
  if (availableWidth < 1 || availableHeight < 1) return [];

  const layers = await Promise.all([
    { color: "#000000", opacity: WATERMARK.opacity * 0.6, offset: 1 },
    { color: "#ffffff", opacity: WATERMARK.opacity, offset: 0 },
  ].map(async ({ color, opacity, offset }) => {
    const { data, info } = await sharp({
      text: {
        text: `<span foreground="${color}" alpha="${opacity}%">${esc(label)}</span>`,
        font: `JetBrains Mono Medium ${fontSize}`,
        fontfile: WATERMARK_FONT,
        rgba: true,
      },
    }).resize(availableWidth, availableHeight, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer({ resolveWithObject: true });

    return { input: data, left: width - margin - info.width + offset, top: height - margin - info.height + offset };
  }));
  return layers;
}

export type ProcessedImage = {
  /** Public, watermarked, EXIF-free WebP. */
  derivative: Buffer;
  width: number;
  height: number;
  watermarked: boolean;
  /** The upload exactly as received, for the private bucket. */
  original: Buffer;
  originalMime: string;
};

export class ImageError extends Error {}

export async function processImage(
  input: Buffer,
  opts: { kind: ProcessKind; handle?: string | null }
): Promise<ProcessedImage> {
  if (input.length === 0) throw new ImageError("That file is empty.");
  if (input.length > MAX_PHOTO_BYTES) throw new ImageError(LARGE_PHOTO_MESSAGE);
  const mime = sniffImage(input);
  if (!mime) throw new ImageError("Please choose a JPG, PNG, WebP or iPhone (HEIC) photo.");

  let decodable = input;
  if (mime === "image/heic") {
    try {
      // Check dimensions before the HEIC decoder allocates a full-size bitmap.
      const { width, height } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
      if (!width || !height || width * height > MAX_INPUT_PIXELS) throw new Error("Invalid dimensions");
      decodable = await heicToJpeg(input);
    } catch {
      throw new ImageError("We couldn’t read that iPhone photo. Try exporting it as JPG.");
    }
  }

  const edge = opts.kind === "avatar" ? AVATAR_EDGE : MAX_LONG_EDGE;
  let base: { data: Buffer; info: { width: number; height: number } };
  try {
    // rotate() applies EXIF orientation; output has no metadata unless asked (GPS gone).
    base = await sharp(decodable, { failOn: "error", limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new ImageError("We couldn’t read that image. Try a different photo.");
  }

  const { width, height } = base.info;
  const label = `ROLLR · ${opts.handle ? "@" + opts.handle.replace(/^@/, "") : "rollr.in"}`;
  const layers = opts.kind === "avatar" ? [] : await watermarkLayers(width, height, label);
  const watermarked = layers.length > 0;
  const pipeline = sharp(base.data);
  if (watermarked) pipeline.composite(layers);
  const derivative = await pipeline.webp({ quality: WEBP_QUALITY }).toBuffer();
  return { derivative, width, height, watermarked, original: input, originalMime: mime };
}
