import { SAMPLE_PROFILE_LABEL, SAMPLE_PROFILE_NOTE } from "@/lib/sample-profile";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Showcase } from "@/components/showcase/showcase";
import { DIRECTORY_CATEGORIES, matchesCategory } from "@/lib/categories";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { loadShowcase, loadShowcaseCreator, showcasePath, siteOrigin } from "@/lib/showcase";
import { showcaseSchema } from "@/lib/showcase-schema";
import { creatorIsDiscoverable, NOT_TAKING_BOOKINGS } from "@/lib/plans";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const { creator, acceptingBriefs } = await loadShowcaseCreator(handle);
  if (!creator) return { title: "Not found", robots: { index: false, follow: false } };
  const mode = hasService(creator, "shoot") ? "shoot" : "edit";
  const price = displayPriceForMode(creator, mode);
  const roles = DIRECTORY_CATEGORIES.filter((category) => matchesCategory(creator, category));
  const role = roles.map((category) => category.singular).join(" & ");
  const cities = creator.cities.join(", ");
  const title = creator.is_sample ? `${creator.full_name} · ${SAMPLE_PROFILE_LABEL} | ROLLR`
    : `${creator.full_name}, ${role} in ${cities} | ROLLR`;
  const description = creator.is_sample ? SAMPLE_PROFILE_NOTE : [
    creator.tagline,
    creator.sub_regions.slice(0, 2).join(", ") || cities,
    price > 0 ? `Starts from ${formatPriceInr(price)}` : null,
    acceptingBriefs ? "Send an enquiry on ROLLR." : NOT_TAKING_BOOKINGS,
  ]
    .filter(Boolean)
    .join(" · ");
  const url = `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    ...(creatorIsDiscoverable(creator) ? {} : { robots: { index: false } }),
    openGraph: { title, description, url, type: creator.is_sample ? "website" : "profile", siteName: "ROLLR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ShowcasePage({ params, searchParams }: Props) {
  const { handle } = await params;
  const { creator, reviews, isDemo, acceptingBriefs } = await loadShowcase(handle);
  if (!creator) notFound();
  const url = `${siteOrigin()}${showcasePath(creator.handle ?? creator.id)}`;
  const { tab } = await searchParams;
  const schema = creator.is_sample ? null : showcaseSchema(creator, reviews, url);
  return (
    <>
      {schema && <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />}
      <Showcase creator={creator} reviews={reviews} url={url} acceptingBriefs={acceptingBriefs} isDemo={isDemo} initialTab={tab === "edit" || tab === "shoot" ? tab : undefined} />
    </>
  );
}
