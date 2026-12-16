import { creatorStoryImage } from "@/lib/og";
import { loadShowcaseCreator, showcasePath, siteOrigin } from "@/lib/showcase";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** Instagram story PNG (1080×1920) for a creator's showcase page. */
export async function GET(_req: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const { creator } = await loadShowcaseCreator(handle);
  if (!creator) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const res = await creatorStoryImage(creator, `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`);
  res.headers.set("Content-Disposition", `attachment; filename="rollr-${encodeURIComponent(creator.handle ?? creator.id)}-story.png"`);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
