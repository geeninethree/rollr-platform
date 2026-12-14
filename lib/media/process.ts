import sharp from "sharp";

export type ProcessKind = "avatar" | "cover" | "work";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_LONG_EDGE = 2400;
const AVATAR_EDGE = 1200;
const WEBP_QUALITY = 80;
const MAX_INPUT_PIXELS = 120_000_000;

/** Visible mark settings live here, not scattered in the code. */
export const WATERMARK = {
  /** Mark text width as a share of the image width. */
  widthRatio: 0.22,
  opacity: 0.55,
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

/** Subtle bottom-right mark; font size scales with the image width. */
export function watermarkSvg(width: number, height: number, label: string): Buffer {
  const fontSize = Math.max(12, Math.round((width * WATERMARK.widthRatio) / Math.max(10, label.length * 0.62)));
  const margin = Math.round(width * WATERMARK.marginRatio);
  const x = width - margin;
  const y = height - margin;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <style>text{font-family:'DejaVu Sans',Arial,sans-serif;font-weight:700;font-size:${fontSize}px;letter-spacing:${(fontSize * 0.06).toFixed(1)}px}</style>
  <text x="${x + 1}" y="${y + 1}" text-anchor="end" fill="#000" fill-opacity="${WATERMARK.opacity * 0.6}">${esc(label)}</text>
  <text x="${x}" y="${y}" text-anchor="end" fill="#fff" fill-opacity="${WATERMARK.opacity}">${esc(label)}</text>
</svg>`;
  return Buffer.from(svg);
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
  if (input.length > MAX_UPLOAD_BYTES) throw new ImageError("That photo is too large (max 25 MB).");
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
  const watermarked = opts.kind !== "avatar";
  let pipeline = sharp(base.data);
  if (watermarked) {
    const label = `ROLLR · ${opts.handle ? "@" + opts.handle.replace(/^@/, "") : "rollr.in"}`;
    pipeline = pipeline.composite([{ input: watermarkSvg(width, height, label), top: 0, left: 0 }]);
  }
  const derivative = await pipeline.webp({ quality: WEBP_QUALITY }).toBuffer();
  return { derivative, width, height, watermarked, original: input, originalMime: mime };
}
