"use client";

import { SAMPLE_PROFILE_NOTE } from "@/lib/sample-profile";
import { SampleProfileLabel } from "@/components/creators/sample-profile-label";
import { useMemo, useState } from "react";
import { ReelPreview } from "@/components/portfolio/reel-preview";
import { GradeComparison } from "@/components/portfolio/grade-comparison";
import { shootMediaOf } from "@/lib/categories";
import { CoverImage } from "@/components/ui/media-frame";
import Link from "next/link";
import {
  ArrowLeft,
  Clapperboard,
  Lock,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SendBriefButton } from "@/components/inquiry/send-brief-button";
import { ExternalLinksSection } from "@/components/portfolio/external-links";
import { ListingStatusBadge } from "@/components/portfolio/listing-status-badge";
import { PortfolioGallery } from "@/components/portfolio/portfolio-gallery";
import { ProfileRateCard } from "@/components/creators/profile-rate-card";
import { ReviewsSection } from "@/components/creators/reviews-section";
import { ProfileShareCard } from "@/components/share/profile-share-card";
import {
  displayPriceForMode,
  formatPriceInr,
  hasService,
  isHybrid,
  priceLabelFrom,
} from "@/lib/format";
import { packagesForMode } from "@/lib/pricing";
import { CITIES, displayCity } from "@/lib/cities";
import { portfolioFrameUrls, portfolioVideoUrls, workCount } from "@/lib/portfolio";
import type { BriefType, CreatorCardModel, ServiceMode } from "@/lib/types";
import { cn } from "@/lib/utils";

type CreatorProfileProps = {
  creator: CreatorCardModel;
  initialTab?: ServiceMode;
  /** Which category page the client came from (for the back link). */
  from?: "videographers";
};

export function CreatorProfile({ creator, initialTab, from }: CreatorProfileProps) {
  const hybrid = isHybrid(creator);
  const canShoot = hasService(creator, "shoot");
  const canEdit = hasService(creator, "edit");

  const defaultTab: ServiceMode =
    initialTab && hasService(creator, initialTab)
      ? initialTab
      : canShoot
        ? "shoot"
        : "edit";

  const [tab, setTab] = useState<ServiceMode>(defaultTab);

  const price = displayPriceForMode(creator, tab);
  const tagline =
    tab === "edit"
      ? (creator.edit_tagline ?? creator.tagline)
      : creator.tagline;
  const bio =
    tab === "edit" ? (creator.edit_bio ?? creator.bio) : creator.bio;
  const tags =
    tab === "edit"
      ? (creator.edit_specialties ?? creator.categories)
      : creator.categories;

  const defaultBriefType: BriefType = useMemo(() => {
    if (tab === "edit" && canEdit) return "edit";
    if (tab === "shoot" && canShoot) return "shoot";
    if (hybrid) return "full_package";
    return canEdit ? "edit" : "shoot";
  }, [tab, canEdit, canShoot, hybrid]);

  const tabPackages = useMemo(() => {
    const all = creator.pricing_packages || [];
    if (all.length === 0) return [];
    const filtered = packagesForMode(all, tab);
    // If tab filter empty (e.g. only shoot packages on edit tab), show all
    return filtered.length > 0 ? filtered : all;
  }, [creator.pricing_packages, tab]);

  const backHref =
    tab === "edit" ? "/editors" : from === "videographers" ? "/videographers" : "/photographers";
  const backLabel =
    tab === "edit" ? "Editors" : from === "videographers" ? "Videographers" : "Photographers";
  const frames = portfolioFrameUrls(creator, tab).slice(0, 6);
  const heroSrc = frames[0];
  const sizes = "(min-width: 1024px) 55vw, 92vw";
  const isVideo = tab === "shoot" && shootMediaOf(creator).includes("video");

  return (
    <div>
      <div className="editorial-shell py-6 sm:py-8">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 text-muted-foreground"
        >
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" />
            Back to {backLabel}
          </Link>
        </Button>

        <section className="mb-8 grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-center">
          <figure className="min-w-0">
            <div className="media-frame aspect-[4/3] rounded-xl bg-card">
              <CoverImage src={heroSrc ?? ""} alt={`${creator.full_name} — featured work`} priority sizes={sizes} />
              {isVideo && <ReelPreview frames={frames} clips={portfolioVideoUrls(creator)} sizes={sizes} />}
              {tab === "edit" && heroSrc && <GradeComparison src={heroSrc} sizes={sizes} />}
            </div>
            {heroSrc && <figcaption className="mt-3 editorial-meta">Featured work · {creator.full_name}</figcaption>}
          </figure>
          <div className="min-w-0">
            <p className="editorial-meta text-primary">{displayCity(creator.sub_regions[0] || creator.cities[0] || CITIES[0].name)}</p>
            <h1 className="profile-title mt-3">{creator.full_name}</h1>
            {creator.is_sample && (
              <div className="mt-3 space-y-2">
                <SampleProfileLabel />
                <p className="text-paper-dim">{SAMPLE_PROFILE_NOTE}</p>
              </div>
            )}
            <p className="mt-4 max-w-[45ch] text-muted-foreground">{tagline}</p>
            <div className="mt-3 space-y-2 editorial-meta">
              <p>{creator.review_count > 0 ? `★ ${creator.rating.toFixed(1)} (${creator.review_count})` : "New on ROLLR"}</p>
              <p>{tab === "edit" && creator.turnaround_label ? creator.turnaround_label : creator.response_label}</p>
              <p className="text-primary">{priceLabelFrom(price)}</p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <SendBriefButton creator={creator} surface={tab} defaultBriefType={defaultBriefType} size="lg" label="Check availability" />
              <ListingStatusBadge status={creator.listing_status} />
            </div>
          </div>
        </section>

        {/* Body */}
        <div className="grid min-w-0 gap-10 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-8">
            {canShoot && canEdit && (
              <div className="inline-flex max-w-full rounded-full border border-line">
                {([
                  ["shoot", "Coverage", Video],
                  ["edit", "Editing", Clapperboard],
                ] as const).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    aria-pressed={tab === key}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 active:scale-[0.97]",
                      tab === key
                        ? "bg-primary text-primary-foreground"
                        : "text-paper-dim hover:text-foreground"
                    )}
                  >
                    <Icon className="relative h-3.5 w-3.5" />
                    <span className="relative">{label}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {tags.map((cat) => (
                <Badge
                  key={cat}
                  variant="secondary"
                  className="px-2.5"
                >
                  {cat}
                </Badge>
              ))}
              {tab === "edit" &&
                creator.edit_softwares?.map((s) => (
                  <Badge key={s} variant="outline">
                    {s}
                  </Badge>
                ))}
            </div>

            <section className="space-y-2">
              <h2 className="text-lg font-semibold tracking-tight">About</h2>
              <p className="max-w-2xl break-words text-base leading-relaxed text-muted-foreground">
                {bio}
              </p>
              <p className="text-sm text-muted-foreground">
                {workCount(creator)} works on ROLLR
              </p>
            </section>

            <PortfolioGallery
              works={creator.works}
              mode={tab}
              creatorName={creator.full_name}
            />

            {!creator.is_sample && creator.profile_id && (
              <ProfileRateCard
                creatorUserId={creator.profile_id}
                creatorName={creator.full_name}
              />
            )}

            {!creator.is_sample && <ExternalLinksSection links={creator.links} />}

            <ReviewsSection
              creatorId={creator.id}
              rating={creator.rating}
              reviewCount={creator.review_count}
            />
          </div>

          <aside className="h-fit min-w-0 space-y-4 lg:sticky lg:top-24">
            <div className="rounded-xl border border-line bg-card p-5">
              <h2 className="text-xl">Packages</h2>
              {!creator.is_sample && <p className="mt-2 text-sm text-muted-foreground">Send an enquiry for a final quote.</p>}

              {tabPackages.filter((p) => p.name.trim()).length > 0 ? (
                <ul className="mt-4 space-y-3 border-t border-border pt-3">
                  {tabPackages
                    .filter((p) => p.name.trim())
                    .slice(0, 8)
                    .map((pkg) => (
                      <li key={pkg.id} className="space-y-0.5">
                        <div className="flex items-start justify-between gap-2 text-sm">
                          <span className="min-w-0 font-medium text-foreground">
                            {pkg.name}
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums text-gold">
                            {pkg.price > 0
                              ? `From ${formatPriceInr(pkg.price)}`
                              : "On request"}
                          </span>
                        </div>
                        <p className="text-sm uppercase tracking-wide text-muted-foreground">
                          {[
                            pkg.unit,
                            pkg.mode === "edit"
                              ? "Edit"
                              : pkg.mode === "both"
                                ? "Shoot + edit"
                                : null,
                            pkg.category,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {pkg.description && (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {pkg.description}
                          </p>
                        )}
                      </li>
                    ))}
                </ul>
              ) : (
                Object.keys(creator.category_prices || {}).length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-border pt-3">
                    {Object.entries(creator.category_prices)
                      .filter(([, p]) => p > 0)
                      .sort((a, b) => a[1] - b[1])
                      .map(([cat, p]) => (
                        <li
                          key={cat}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="min-w-0 truncate text-muted-foreground">
                            {cat}
                          </span>
                          <span className="shrink-0 font-medium tabular-nums text-gold">
                            {formatPriceInr(p)}
                          </span>
                        </li>
                      ))}
                  </ul>
                )
              )}

              {creator.pricing_notes && (
                <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">
                  {creator.pricing_notes}
                </p>
              )}

              <div className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
                <Lock className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>If they accept your enquiry, they’ll message you on WhatsApp. Their number stays private.</p>
              </div>
            </div>

            <ProfileShareCard
              listingId={creator.id}
              creatorName={creator.full_name}
              compact
            />

            <div className="rounded-sm border border-border/80 bg-card/60 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Services</p>
              <p className="mt-1 break-words">
                {creator.service_modes
                  .map((m) =>
                    m === "shoot" ? "Event coverage" : "Editing / post"
                  )
                  .join(" · ")}
              </p>
              <p className="mt-3 font-medium text-foreground">Areas</p>
              <p className="mt-1 break-words">
                {creator.sub_regions.map(displayCity).join(", ")}
              </p>
            </div>
          </aside>
        </div>
      </div>

    </div>
  );
}
