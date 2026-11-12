"use client";

import { useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { AreaTicker } from "@/components/discover/area-ticker";
import { CategoryChooser } from "@/components/discover/category-chooser";
import { ContactSheetStory } from "@/components/discover/contact-sheet-story";
import { CreatorCard } from "@/components/creators/creator-card";
import { Reveal } from "@/components/motion/reveal";
import { DIRECTORY_CATEGORIES, matchesCategory } from "@/lib/categories";
import { duration, ease } from "@/lib/motion";
import { coverForMode } from "@/lib/portfolio";
import { usePublishedCreators } from "@/lib/use-creators";

const u = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

/** Atmosphere stills used only when no live creators are available. */
const FALLBACK_FRAMES = [
  u("photo-1492691527719-9d1e07e534b4"),
  u("photo-1478720568477-152d9b164e26"),
  u("photo-1519741497674-611481863552"),
  u("photo-1501386761578-eac5c94b800a"),
];

export function HomeView() {
  const reduce = useReducedMotion();
  const { creators } = usePublishedCreators();

  const frames = useMemo(() => {
    const urls = creators.flatMap((c) => [
      c.cover_url,
      ...c.portfolio,
      ...(c.edit_portfolio ?? []),
    ]);
    const uniq = Array.from(new Set(urls.filter(Boolean)));
    return uniq.length >= 4 ? uniq : FALLBACK_FRAMES;
  }, [creators]);

  const covers = useMemo(() => {
    const out: Record<string, string> = {};
    DIRECTORY_CATEGORIES.forEach((cat, i) => {
      const c = creators.find((x) => matchesCategory(x, cat) && !Object.values(out).includes(coverForMode(x, cat.mode)));
      out[cat.slug] = c ? coverForMode(c, cat.mode) : FALLBACK_FRAMES[i];
    });
    return out;
  }, [creators]);

  const fresh = useMemo(() => {
    const picks = DIRECTORY_CATEGORIES.map((cat) => {
      const c = creators.find((x) => matchesCategory(x, cat));
      return c ? { c, cat } : null;
    }).filter(Boolean) as { c: (typeof creators)[number]; cat: (typeof DIRECTORY_CATEGORIES)[number] }[];
    const seen = new Set<string>();
    return picks.filter(({ c }) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
  }, [creators]);

  const rise = (d: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16, filter: "blur(6px)" },
          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
          transition: { duration: duration.slow, ease: ease.out, delay: d },
        };

  return (
    <div>
      <section className="page-shell relative pb-10 pt-8 sm:pb-14 sm:pt-12">
        <motion.div
          aria-hidden
          initial={reduce ? false : { opacity: 0, rotate: 0, y: 24 }}
          animate={{ opacity: 1, rotate: 4, y: 0 }}
          transition={{ duration: duration.slow, ease: ease.out, delay: 0.15 }}
          className="pointer-events-none absolute right-8 top-10 hidden w-[28%] max-w-[360px] grid-cols-3 gap-1.5 border border-line bg-[#14130f] p-2.5 lg:grid"
        >
          {frames.slice(0, 9).map((src, i) => (
            <div key={src + i} className="relative aspect-[4/5] overflow-hidden bg-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
              <span className="frame-no absolute bottom-1 left-1 text-[9px] text-primary">
                {String(i + 1).padStart(2, "0")}A
              </span>
              {i === 4 && <span className="absolute inset-1.5 rounded-full border-2 border-grease" />}
            </div>
          ))}
        </motion.div>
        <motion.p {...rise(0)} className="text-overline text-primary">
          Mumbai · 0% commission · alpha
        </motion.p>
        <motion.h1
          {...rise(0.05)}
          className="display-xl mt-3 max-w-[16ch] text-[3.4rem] sm:text-[5rem] lg:text-[6.25rem]"
        >
          Mumbai&apos;s photographers, videographers{" "}
          <span className="text-primary">&amp;</span> editors.
        </motion.h1>
        <motion.p
          {...rise(0.1)}
          className="mt-5 max-w-xl text-[15px] leading-relaxed text-foreground/70 sm:text-base"
        >
          Send one brief. If they take the job, they WhatsApp you. You pay
          them directly, ROLLR takes nothing.
        </motion.p>

        <motion.div {...rise(0.15)} className="mt-8 sm:mt-10">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/50">
            Who do you need?
          </p>
          <CategoryChooser covers={covers} />
        </motion.div>
      </section>

      <AreaTicker />

      <ContactSheetStory frames={frames} />

      {fresh.length > 0 && (
        <section className="page-shell space-y-6 py-16 sm:py-24">
          <Reveal className="flex items-end justify-between gap-3 border-b border-border pb-3">
            <h2 className="text-3xl sm:text-4xl">Fresh on the sheet</h2>
            <span className="font-mono text-[11px] uppercase tracking-wider text-foreground/45">
              One from each
            </span>
          </Reveal>
          <div className="grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6">
            {fresh.map(({ c, cat }, i) => (
              <CreatorCard
                key={c.id}
                creator={c}
                surface={cat.mode}
                medium={cat.medium}
                index={i}
              />
            ))}
          </div>
        </section>
      )}

      <section className="page-shell pb-20">
        <Reveal className="grid gap-6 border-t border-border pt-10 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <p className="frame-no">FOR CREATORS</p>
            <h2 className="mt-2 text-4xl sm:text-5xl">Keep 100% of the job.</h2>
            <p className="mt-3 max-w-lg text-[15px] text-foreground/70">
              List free in alpha. Briefs land in your inbox; you decide who
              gets your WhatsApp.
            </p>
          </div>
          <Link
            href="/start"
            className="inline-flex h-12 items-center justify-center border border-foreground/30 px-6 text-sm font-semibold transition-[transform,border-color] duration-200 hover:border-foreground active:scale-[0.97]"
          >
            List your work
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
