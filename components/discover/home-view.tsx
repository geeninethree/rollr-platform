import Image from "next/image";
import Link from "next/link";
import { AreaTicker } from "@/components/discover/area-ticker";
import { CategoryChooser } from "@/components/discover/category-chooser";
import { ContactSheetStory } from "@/components/discover/contact-sheet-story";
import { CreatorCard } from "@/components/creators/creator-card";
import { Reveal } from "@/components/motion/reveal";
import { DIRECTORY_CATEGORIES, matchesCategory, type CategoryDef } from "@/lib/categories";
import { cityNames } from "@/lib/cities";
import { DEMO_DATA } from "@/lib/demo";
import { PLAN_COPY } from "@/lib/plans";
import { coverForMode } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";

const u = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

/** Sample frames for demo previews. */
const FALLBACK_FRAMES = [
  u("photo-1492691527719-9d1e07e534b4"),
  u("photo-1478720568477-152d9b164e26"),
  u("photo-1519741497674-611481863552"),
  u("photo-1501386761578-eac5c94b800a"),
];

export function HomeView({ creators }: { creators: CreatorCardModel[] }) {
  const frames = Array.from(new Set(creators.flatMap((creator) => [
    creator.cover_url, ...creator.portfolio, ...(creator.edit_portfolio ?? []),
  ]).filter(Boolean))).slice(0, 9);
  if (!frames.length && DEMO_DATA) frames.push(...FALLBACK_FRAMES);

  const covers: Partial<Record<CategoryDef["slug"], string>> = {};
  const seen = new Set<string>();
  const fresh = DIRECTORY_CATEGORIES.flatMap((cat, index) => {
    const primary = creators.find((creator) => matchesCategory(creator, cat));
    const cover = primary && coverForMode(primary, cat.mode);
    covers[cat.slug] = cover || (DEMO_DATA ? FALLBACK_FRAMES[index] : undefined);
    const c = creators.find((creator) => !seen.has(creator.id) && matchesCategory(creator, cat));
    if (!c) return [];
    seen.add(c.id);
    return [{ c, cat }];
  });

  return (
    <div>
      <section className="page-shell relative pb-10 pt-8 sm:pb-14 sm:pt-12">
        {frames.length > 0 && <div
          aria-hidden
          className="pointer-events-none absolute right-8 top-10 hidden w-[28%] max-w-[360px] rotate-[4deg] grid-cols-3 gap-1.5 border border-line bg-card p-2.5 lg:grid"
        >
          {frames.slice(0, 9).map((src, i) => (
            <div key={src + i} className="relative aspect-[4/5] overflow-hidden bg-ink">
              <Image src={src} alt="" fill sizes="(min-width: 1024px) 110px, 1px" className="object-cover" draggable={false} />
              <span className="frame-no absolute bottom-1 left-1 text-[9px] text-primary">
                {String(i + 1).padStart(2, "0")}A
              </span>
              {i === 4 && <span className="absolute inset-1.5 rounded-full border-2 border-grease" />}
            </div>
          ))}
        </div>}
        <p className="text-overline text-primary">
          {cityNames} · 0% commission · alpha
        </p>
        <h1
          className="display-xl mt-3 max-w-[16ch] text-[3.4rem] sm:text-[5rem] lg:text-[6.25rem]"
        >
          Photographers, videographers <span className="text-primary">&amp;</span> editors in {cityNames}.
        </h1>
        <p
          className="mt-5 max-w-xl text-[15px] leading-relaxed text-foreground/70 sm:text-base"
        >
          Send one brief. If they take the job, they WhatsApp you. You pay
          them directly, ROLLR takes nothing.
        </p>

        <div className="mt-8 sm:mt-10">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Who do you need?
          </p>
          <CategoryChooser covers={covers} />
        </div>
      </section>

      <AreaTicker />

      <ContactSheetStory frames={frames} />

      {fresh.length > 0 && (
        <section className="page-shell space-y-6 py-16 sm:py-24">
          <Reveal className="flex items-end justify-between gap-3 border-b border-border pb-3">
            <h2 className="text-3xl sm:text-4xl">Fresh on the sheet</h2>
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
              {PLAN_COPY.short} Briefs go straight to your inbox.
            </p>
          </div>
          <Link
            href="/start"
            className="inline-flex h-12 items-center justify-center rounded-md border border-foreground/30 px-6 text-sm font-semibold transition-[transform,border-color] duration-200 hover:border-foreground active:scale-[0.97]"
          >
            List your work
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
