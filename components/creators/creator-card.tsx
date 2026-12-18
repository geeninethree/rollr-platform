"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Link } from "next-view-transitions";
import { motion, useReducedMotion } from "motion/react";
import { displayPriceForMode, isHybrid, priceLabelFrom } from "@/lib/format";
import { coverForMode, featuredUrls } from "@/lib/portfolio";
import { shootMediaOf } from "@/lib/categories";
import { pressScale, spring } from "@/lib/motion";
import type { CreatorCardModel, ServiceMode, ShootMedium } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HeartButton } from "@/components/shortlist/heart-button";
import { isAvailabilityStale, STALE_AVAILABILITY_LABEL } from "@/lib/busy-dates";

type CreatorCardProps = {
  creator: CreatorCardModel;
  surface?: ServiceMode;
  medium?: ShootMedium;
  categories?: string[];
  eventDate?: string;
  index?: number;
};

/** Contact-sheet frame label: 01A, 02A … */
export function frameLabel(i: number) {
  return `${String(i + 1).padStart(2, "0")}A`;
}

/** Shared-element name: card photo morphs into the profile hero. */
export function creatorPhotoTransitionName(id: string) {
  return `creator-photo-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/**
 * Photo-led, borderless card (DESIGN.md §Creator card).
 * - Hover (desktop) or press-and-hold (touch) flips through up to 4 frames.
 * - One price line only.
 * - Photo carries a view-transition-name so it morphs into the profile hero.
 */
export function CreatorCard({
  creator,
  surface = "shoot",
  medium,
  categories,
  index = 0,
}: CreatorCardProps) {
  const reduce = useReducedMotion();
  const isEdit = surface === "edit";
  const tagline = isEdit
    ? (creator.edit_tagline ?? creator.tagline)
    : creator.tagline;
  const price = displayPriceForMode(creator, surface, categories, medium);
  const cover = coverForMode(creator, surface);

  const frames = useMemo(() => {
    const urls = [cover, ...featuredUrls(creator, surface, 4)];
    return Array.from(new Set(urls.filter(Boolean))).slice(0, 4);
  }, [cover, creator, surface]);

  const [armed, setArmed] = useState(false);
  const [active, setActive] = useState(false);
  const [frame, setFrame] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!active || reduce || frames.length < 2) {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      if (!active) setFrame(0);
      return;
    }
    setFrame(1);
    timer.current = setInterval(
      () => setFrame((f) => (f + 1) % frames.length),
      700
    );
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [active, reduce, frames.length]);

  // Every card opens the creator's shareable showcase page.
  const profileHref = creator.handle
    ? `/@${creator.handle}`
    : `/creators/${creator.id}${isEdit ? "?tab=edit" : medium === "video" ? "?from=videographers" : ""}`;

  const media = shootMediaOf(creator);
  const role = isEdit
    ? "Editor"
    : media.length > 1
      ? "Photo + video"
      : media[0] === "video"
        ? "Video"
        : "Photo";
  const extra = isHybrid(creator) ? (isEdit ? " · also shoots" : " · also edits") : "";
  const area = creator.sub_regions.slice(0, 2).join(" · ") || creator.cities.join(", ");

  const start = () => {
    if (reduce || frames.length < 2) return;
    setArmed(true);
    setActive(true);
  };
  const stop = () => setActive(false);

  return (
    <motion.div
      whileTap={reduce ? undefined : { scale: pressScale }}
      className="relative min-w-0"
    >
      <Link
        href={profileHref}
        className="group block min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        onPointerEnter={(e) => e.pointerType === "mouse" && start()}
        onPointerLeave={stop}
        onPointerDown={(e) => e.pointerType !== "mouse" && start()}
        onPointerUp={(e) => e.pointerType !== "mouse" && stop()}
        onPointerCancel={stop}
        onFocus={start}
        onBlur={stop}
      >
        <div
          className="media-frame relative aspect-[4/5] w-full rounded-xl bg-secondary"
          style={{ viewTransitionName: creatorPhotoTransitionName(creator.id) }}
        >
          {frames.map((src, i) =>
            i === 0 || armed ? (
              <Image
                key={src}
                src={src}
                alt={i === 0 ? `${creator.full_name} — portfolio frame` : ""}
                fill
                sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 48vw, (max-width: 1280px) 32vw, 400px"
                className={cn(
                  "object-cover transition-opacity duration-200 ease-out-expo",
                  i === frame ? "opacity-100" : "opacity-0"
                )}
                priority={index === 0 && i === 0}
              />
            ) : null
          )}
          {/* film-edge frame counter */}
          {frames.length > 1 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex gap-1 p-2">
              {frames.map((_, i) => (
                <span
                  key={i}
                  className="relative h-[2px] flex-1 overflow-hidden bg-paper/25"
                >
                  {i === frame && (
                    <motion.span
                      layoutId={reduce ? undefined : `frame-tick-${creator.id}`}
                      transition={spring.snappy}
                      className="absolute inset-0 bg-paper"
                    />
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-3">
          <span className="frame-no">{frameLabel(index)}</span>
          <span className="font-mono text-[11px] tabular-nums text-foreground/70">
            {priceLabelFrom(price)}
          </span>
        </div>
        <h3 className="mt-1 truncate text-[22px] leading-none text-foreground transition-colors duration-200 group-hover:text-primary sm:text-2xl">
          {creator.full_name}
        </h3>
        <p className="mt-1.5 truncate text-[13px] text-foreground/70">
          {tagline}
        </p>
        <p className="mt-1 break-words font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {role}
          {extra}
          {area && ` · ${area}`}
          {creator.review_count > 0
            ? ` · ★ ${creator.rating.toFixed(1)}`
            : " · New"}
        </p>
        {isAvailabilityStale(creator.availability_confirmed_at) && (
          <p className="mt-1 text-xs text-muted-foreground">{STALE_AVAILABILITY_LABEL}</p>
        )}
      </Link>
      {creator.handle && (
        <HeartButton handle={creator.handle} name={creator.full_name} className="absolute right-2 top-2 z-[3]" />
      )}
    </motion.div>
  );
}
