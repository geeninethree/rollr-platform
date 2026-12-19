"use client";

import { forwardRef, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { CreatorCard } from "@/components/creators/creator-card";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { EmptyState } from "@/components/ui/empty-state";
import { editorial } from "@/lib/motion";
import type { CreatorCardModel, ServiceMode, ShootMedium } from "@/lib/types";

const DirectoryTile = forwardRef<HTMLDivElement, { children: ReactNode; delay: number }>(
  function DirectoryTile({ children, delay }, ref) {
    const present = useIsPresent();
    const reduce = useReducedMotion();

    return (
      <motion.div
        ref={ref}
        data-directory-tile=""
        className="min-w-0"
        inert={!present}
        layout={reduce ? false : "position"}
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? undefined : { opacity: 0, y: -6 }}
        transition={{ ...editorial.swap, opacity: { duration: 0.15 } }}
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
};

export function CreatorGrid({
  creators,
  surface = "shoot",
  medium,
  categories,
  eventDate,
  onClearFilters,
  emptyTitle = "No creators match",
  emptyBody = "Try another area, category, or clear filters.",
}: CreatorGridProps) {
  return (
    <div className="relative">
      <div className="relative grid min-w-0 grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-14">
        <AnimatePresence initial={false} mode="popLayout">
          {creators.map((creator, i) => (
            <DirectoryTile key={creator.id} delay={(i % 3) * editorial.stagger}>
              <CreatorCard
                creator={creator}
                surface={surface}
                medium={medium}
                categories={categories}
                eventDate={eventDate}
                index={i}
              />
            </DirectoryTile>
          ))}
        </AnimatePresence>
      </div>
      {creators.length === 0 && (
        <EditorialReveal mount className="space-y-4">
          <EmptyState title={emptyTitle} body={emptyBody} className="py-14" />
          {onClearFilters && (
            <div className="text-center">
              <button
                type="button"
                onClick={onClearFilters}
                className="font-mono text-xs uppercase tracking-wider text-foreground/60 underline-offset-4 hover:text-foreground hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </EditorialReveal>
      )}
    </div>
  );
}
