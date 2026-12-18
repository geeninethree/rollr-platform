import { creatorOgImage } from "@/lib/og";
import { loadShowcaseCreator } from "@/lib/showcase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "ROLLR creator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type ImageParams = { handle: string };

export default async function Image({ params }: { params: ImageParams | Promise<ImageParams> }) {
  const { handle } = await params;
  const { creator } = await loadShowcaseCreator(handle);
  const headers = { "Cache-Control": "no-store" };
  if (!creator) return new Response("Not found", { status: 404, headers });
  const response = await creatorOgImage(creator);
  response.headers.set("Cache-Control", headers["Cache-Control"]);
  return response;
}
