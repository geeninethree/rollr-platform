import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Showcase } from "@/components/showcase/showcase";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { loadShowcase, showcasePath, siteOrigin } from "@/lib/showcase";

type Props = { params: { handle: string } };

// Fully server-rendered; revalidate so shared links stay fast but fresh.
export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { creator } = await loadShowcase(decodeURIComponent(params.handle));
  if (!creator) return { title: "Not found", robots: { index: false } };
  const mode = hasService(creator, "shoot") ? "shoot" : "edit";
  const price = displayPriceForMode(creator, mode);
  const title = `${creator.full_name} — ${creator.tagline}`;
  const description = [
    creator.tagline,
    creator.sub_regions.slice(0, 2).join(", ") || "Mumbai",
    price > 0 ? `Starts from ${formatPriceInr(price)}` : null,
    "Send a brief on ROLLR.",
  ]
    .filter(Boolean)
    .join(" · ");
  const url = `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "profile", siteName: "ROLLR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ShowcasePage({ params }: Props) {
  const { creator, reviews } = await loadShowcase(decodeURIComponent(params.handle));
  if (!creator) notFound();
  const url = `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`;
  return <Showcase creator={creator} reviews={reviews} url={url} />;
}
