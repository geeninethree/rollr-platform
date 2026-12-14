import { creatorOgImage } from "@/lib/og";
import { loadShowcaseCreator } from "@/lib/showcase";

export const runtime = "edge";
export const alt = "ROLLR creator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type ImageParams = { handle: string };

export default async function Image({ params }: { params: ImageParams | Promise<ImageParams> }) {
  const { handle } = await params;
  const { creator } = await loadShowcaseCreator(handle);
  if (!creator) return new Response("Not found", { status: 404 });
  return creatorOgImage(creator);
}
