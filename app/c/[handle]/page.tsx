import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Showcase } from "@/components/showcase/showcase";
import { DIRECTORY_CATEGORIES, matchesCategory } from "@/lib/categories";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { loadShowcase, loadShowcaseCreator, showcasePath, siteOrigin } from "@/lib/showcase";
import { showcaseSchema } from "@/lib/showcase-schema";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const { creator } = await loadShowcaseCreator(handle);
  if (!creator) return { title: "Not found", robots: { index: false, follow: false } };
  const mode = hasService(creator, "shoot") ? "shoot" : "edit";
  const price = displayPriceForMode(creator, mode);
  const roles = DIRECTORY_CATEGORIES.filter((category) => matchesCategory(creator, category));
  const role = roles.map((category) => category.singular).join(" & ");
  const cities = creator.cities.join(", ");
  const title = `${creator.full_name}, ${role} in ${cities} | ROLLR`;
  const description = [
    creator.tagline,
    creator.sub_regions.slice(0, 2).join(", ") || cities,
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
  const { handle } = await params;
  const { creator, reviews, isDemo } = await loadShowcase(handle);
  if (!creator) notFound();
  const url = `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`;
  const schema = showcaseSchema(creator, isDemo ? [] : reviews, url);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <Showcase creator={creator} reviews={reviews} url={url} />
    </>
  );
}
