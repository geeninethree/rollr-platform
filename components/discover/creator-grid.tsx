"use client";

import { forwardRef, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { CreatorCard } from "@/components/creators/creator-card";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { EmptyState } from "@/components/ui/empty-state";
import { editorial, spring } from "@/lib/motion";
import type { CreatorCardModel, ServiceMode, ShootMedium } from "@/lib/types";
import { cn } from "@/lib/utils";

const DirectoryTile = forwardRef<HTMLDivElement, { children: ReactNode; delay: number; className?: string }>(
  function DirectoryTile({ children, delay, className }, ref) {
    const present = useIsPresent();
    const reduce = useReducedMotion();

    return (
      <motion.div ref={ref} data-directory-tile="" className={cn("min-w-0", className)}
        inert={!present} layout={reduce ? false : "position"}
        initial={reduce ? false : { opacity: 0.55, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? undefined : { opacity: 0.25, y: -12, scale: 0.98 }}
        transition={{ ...spring.snappy, opacity: { duration: editorial.scrubSwap } }}
      >
        <EditorialReveal delay={delay} className="directory-tile">{children}</EditorialReveal>
      </motion.div>
    );
  },
);

type CreatorGridProps = {
  creators: CreatorCardModel[];
  surface?: ServiceMode;
  medium?: ShootMedium;
  categories?: string[];
  eventDate?: string;
  onClearFilters?: () => void;
  emptyTitle?: string;
  emptyBody?: string;
  editorialOpening?: boolean;
  compact?: boolean;
  reservedPhotos?: string[];
};

export function CreatorGrid({
  creators, surface = "shoot", medium, categories, eventDate, onClearFilters,
  emptyTitle = "No matching profiles", emptyBody = "Try another area, category, or clear filters.",
  editorialOpening = false, compact = false, reservedPhotos,
}: CreatorGridProps) {
  const opening = editorialOpening && creators.length >= 3;

  return (
    <div className="relative">
      <div className={cn(
        "relative min-w-0 gap-x-4 gap-y-8 lg:gap-x-6 lg:gap-y-10",
        compact
          ? "no-scrollbar flex snap-x snap-mandatory overflow-x-auto px-1 pb-2 pt-1 md:grid md:grid-cols-3 md:overflow-visible"
          : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12",
      )}>
        <AnimatePresence initial={false} mode="popLayout">
          {creators.map((creator, i) => (
            <DirectoryTile key={`${creator.id}:${surface}:${medium ?? ""}`} delay={(i % 3) * editorial.stagger}
              className={compact ? "w-[86%] shrink-0 snap-start md:w-auto"
                : opening && i === 0 ? "lg:col-span-6" : opening && i < 3 ? "lg:col-span-3" : "lg:col-span-4"}>
              <CreatorCard creator={creator} surface={surface} medium={medium} categories={categories}
                eventDate={eventDate} lead={opening && i === 0} companion={opening && i > 0 && i < 3}
                compact={compact} reservedPhotos={reservedPhotos} />
            </DirectoryTile>
          ))}
        </AnimatePresence>
      </div>
      {creators.length === 0 && (
        <EditorialReveal mount className="space-y-2">
          <EmptyState title={emptyTitle} body={emptyBody} className="py-8" />
          {onClearFilters && (
            <div className="text-center">
              <button type="button" onClick={onClearFilters}
                className="min-h-11 font-mono text-xs uppercase tracking-wider text-paper-dim underline-offset-4 hover:text-paper hover:underline">
                Clear filters
              </button>
            </div>
          )}
        </EditorialReveal>
      )}
    </div>
  );
}
