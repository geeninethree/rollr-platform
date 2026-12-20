"use client";

import Link from "next/link";
import { FramePreview } from "@/components/portfolio/frame-preview";
import { displayPriceForMode, isHybrid, priceLabelFrom } from "@/lib/format";
import { portfolioFrameUrls, creatorProfileHref } from "@/lib/portfolio";
import { shootMediaOf } from "@/lib/categories";
import { displayCity } from "@/lib/cities";
import type { CreatorCardModel, ServiceMode, ShootMedium } from "@/lib/types";
import { HeartButton } from "@/components/shortlist/heart-button";
import { isAvailabilityStale, STALE_AVAILABILITY_LABEL } from "@/lib/busy-dates";

type CreatorCardProps = {
  creator: CreatorCardModel;
  surface?: ServiceMode;
  medium?: ShootMedium;
  categories?: string[];
  eventDate?: string;
  lead?: boolean;
  companion?: boolean;
  compact?: boolean;
  reservedPhotos?: string[];
};

export function CreatorCard({
  creator, surface = "shoot", medium, categories, eventDate, lead, companion, compact, reservedPhotos,
}: CreatorCardProps) {
  const isEdit = surface === "edit";
  const tagline = isEdit ? creator.edit_tagline ?? creator.tagline : creator.tagline;
  const price = displayPriceForMode(creator, surface, categories, medium);
  const urls = portfolioFrameUrls(creator, surface);
  const distinct = reservedPhotos ? urls.filter((src) => !reservedPhotos.includes(src)) : urls;
  const frames = (distinct.length ? distinct : urls).slice(0, 4).map((src) => ({ src, caption: creator.full_name }));
  const profileHref = creatorProfileHref(creator, surface, medium);
  const media = shootMediaOf(creator);
  const role = isEdit ? "Editor" : media.length > 1 ? "Photo + video" : media[0] === "video" ? "Video" : "Photo";
  const extra = isHybrid(creator) ? (isEdit ? " · also shoots" : " · also edits") : "";
  const area = creator.sub_regions.slice(0, 2).map(displayCity).join(" · ") || creator.cities.map(displayCity).join(", ");
  const desktopSize = lead ? "min(47vw, 660px)" : companion ? "min(22vw, 320px)" : "min(31vw, 432px)";
  const sizes = compact
    ? "(max-width: 767px) 83vw, (min-width: 1440px) 432px, 31vw"
    : `(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 48vw, ${desktopSize}`;
  const Title = compact ? "h3" : "h2";

  return (
    <article className="relative min-w-0">
      <FramePreview key={frames.map(({ src }) => src).join("\n")} frames={frames}
        aspect={compact ? "aspect-[4/3] sm:aspect-[3/2]" : lead ? "aspect-[4/5] lg:aspect-[16/10]" : "aspect-[4/5]"}
        sizes={sizes} href={profileHref} linkLabel={`View ${creator.full_name}’s portfolio`} />
      <Title className="mt-3 text-[22px] font-bold normal-case leading-tight [overflow-wrap:anywhere] sm:text-2xl">
        <Link href={profileHref} className="hover:text-primary">{creator.full_name}</Link>
      </Title>
      {tagline && <p className="mt-1 text-sm text-muted-foreground">{displayCity(tagline)}</p>}
      <p className="mt-1 editorial-meta">
        {role}{extra}{area && ` · ${area}`}
        {creator.review_count > 0 && ` · ★ ${creator.rating.toFixed(1)}`}
      </p>
      <p className="mt-2 editorial-meta text-primary">{priceLabelFrom(price)}</p>
      {(!compact || eventDate) && isAvailabilityStale(creator.availability_confirmed_at) && (
        <p className="mt-1 text-sm text-muted-foreground">{STALE_AVAILABILITY_LABEL}</p>
      )}
      {creator.handle && (
        <HeartButton handle={creator.handle} name={creator.full_name} className="absolute right-2 top-2 z-[3]" />
      )}
    </article>
  );
}
