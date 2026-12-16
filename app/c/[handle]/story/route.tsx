import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { creatorStoryImage } from "@/lib/og";
import { loadShowcaseCreator, showcasePath, siteOrigin } from "@/lib/showcase";
import { onboardingDemo } from "@/lib/onboarding-demo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fontFiles = [
  { name: "Archivo", file: "ArchivoBlack-Regular.ttf", weight: 900 },
  { name: "Mono", file: "JetBrainsMono-Medium.ttf", weight: 500 },
] as const;

function storyFonts() {
  return Promise.all(fontFiles.map(async ({ name, file, weight }) => ({
    name, weight, style: "normal" as const,
    data: new Uint8Array(await readFile(`assets/og/${file}`)).buffer,
  })));
}

async function storyJpeg(photo: Uint8Array) {
  const jpeg = await sharp(photo).resize({ width: 1080, withoutEnlargement: true }).jpeg().toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

/** Instagram story PNG (1080×1920) for a creator's showcase page. */
export async function GET(_req: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const { creator, isDemo } = await loadShowcaseCreator(handle);
  if (!creator) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const origin = creator.id.startsWith("demo-") && isDemo ? new URL(_req.url).origin : siteOrigin();
  const photoId = creator.cover_url.match(/^\/api\/onboarding\/photo\/([a-f0-9-]+)$/i)?.[1];
  const photo = isDemo && photoId ? onboardingDemo.photos.get(photoId) : undefined;
  const res = await creatorStoryImage(creator, `${origin}${showcasePath(creator.handle ?? creator.id)}`, {
    fonts: await storyFonts(), hero: photo ? await storyJpeg(photo) : undefined, convertWebp: storyJpeg,
  });
  res.headers.set("Content-Disposition", `attachment; filename="rollr-${encodeURIComponent(creator.handle ?? creator.id)}-story.png"`);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
