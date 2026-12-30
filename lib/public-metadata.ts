import type { Metadata } from "next";
import { PLAN_COPY } from "@/lib/plans";
import { CITIES } from "@/lib/cities";

export const siteTitle = "ROLLR | Photographers, videographers & editors";
export const siteCoverage = `${CITIES.map(({ name }) => name).join(" & ")} photographers, videographers & editors`;
export const siteDescription = `${siteCoverage}. ${PLAN_COPY.promise} ${PLAN_COPY.afterTrial}`;

export const website = { type: "website", siteName: "ROLLR", locale: "en_IN" } as const;
export const shareImage = { url: "/opengraph-image", width: 1200, height: 630, alt: `ROLLR — ${siteDescription}` };

export function publicPageMetadata(
  url: string,
  title: string,
  description: string,
  hasDirectoryImage = false,
): Metadata {
  const shareTitle = url === "/" ? title : `${title} | ROLLR`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...website,
      url,
      title: shareTitle,
      description,
      ...(hasDirectoryImage ? {} : { images: [shareImage] }),
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      ...(hasDirectoryImage ? {} : { images: [shareImage] }),
    },
  };
}
