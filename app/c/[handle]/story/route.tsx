import { creatorStoryImage } from "@/lib/og";
import { loadShowcase, showcasePath, siteOrigin } from "@/lib/showcase";

export const runtime = "nodejs";

/** Instagram story PNG (1080×1920) for a creator's showcase page. */
export async function GET(_req: Request, { params }: { params: { handle: string } }) {
  const { creator } = await loadShowcase(decodeURIComponent(params.handle));
  if (!creator) return new Response("Not found", { status: 404 });
  const res = await creatorStoryImage(creator, `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`);
  res.headers.set("Content-Disposition", `attachment; filename="rollr-${creator.handle}-story.png"`);
  res.headers.set("Cache-Control", "public, max-age=300");
  return res;
}
