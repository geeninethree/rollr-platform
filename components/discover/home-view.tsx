import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CityLine } from "@/components/discover/city-line";
import { CategoryChooser } from "@/components/discover/category-chooser";
import { ContactSheetStory } from "@/components/discover/contact-sheet-story";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import { DIRECTORY_CATEGORIES, matchesCategory } from "@/lib/categories";
import { CITIES } from "@/lib/cities";
import { DEMO_DATA } from "@/lib/demo";
import { PLAN_COPY } from "@/lib/plans";
import { coverForMode, featuredUrls, worksForMode } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";

const samples = [
  "photo-1519741497674-611481863552",
  "photo-1501386761578-eac5c94b800a",
  "photo-1492691527719-9d1e07e534b4",
  "photo-1478720568477-152d9b164e26",
].map((id): PreviewFrame => ({
  src: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`,
  caption: "Sample photography",
}));

export function HomeView({ creators }: { creators: CreatorCardModel[] }) {
  const entries = DIRECTORY_CATEGORIES.map((category, index) => {
    const creator = creators.find((entry) => matchesCategory(entry, category) && coverForMode(entry, category.mode));
    const frames = creator
      ? Array.from(new Set([coverForMode(creator, category.mode), ...featuredUrls(creator, category.mode, 3)]))
        .filter(Boolean)
        .map((src): PreviewFrame => ({ src, caption: creator.full_name }))
      : DEMO_DATA ? [samples[index], samples[3]] : [];
    const edits = creator && category.mode === "edit" ? worksForMode(creator.works, "edit") : [];
    const beforeIndex = edits.findIndex((work, i) =>
      work.title?.trim().toLowerCase() === "before" &&
      Boolean(work.url && edits[i + 1]?.url) &&
      edits[i + 1]?.title?.trim().toLowerCase() === "after",
    );
    const pair = beforeIndex < 0 ? undefined : edits.slice(beforeIndex, beforeIndex + 2)
      .map((work, index) => ({ src: work.url, caption: index === 0 ? "Before" : "After" }));
    return { category, creator, frames, pair };
  });
  const covers = entries.flatMap(({ frames }) => frames.slice(0, 1));
  const lead = covers[0];
  const second = covers.find((frame) => frame.src !== lead?.src && frame.caption !== lead?.caption)
    ?? (DEMO_DATA && lead?.caption === "Sample photography" ? samples[1] : undefined);
  const storyFrames = Array.from(new Map([...covers, ...entries.flatMap(({ frames }) => frames)].map((frame) => [frame.src, frame])).values()).slice(0, 3);
  const [firstCity, secondCity] = CITIES;
  const [photo, ...otherRoles] = DIRECTORY_CATEGORIES;

  return (
    <>
      <section className="editorial-shell grid items-center gap-8 pb-10 pt-10 lg:min-h-[min(740px,calc(100svh-64px))] lg:grid-cols-12 lg:gap-6 lg:py-14">
        <div className="min-w-0 [container-type:inline-size] lg:col-span-7">
          <p className="editorial-meta mb-3 font-semibold tracking-wide text-foreground sm:text-sm">
            <span className="whitespace-nowrap">{firstCity.name} {"\u00B7"} {secondCity.name}</span>{" "}
            <span className="whitespace-nowrap">{"\u00B7"} <span className="text-primary">0% commission</span></span>
          </p>
          <h1 className="cover-title">
            <span>PHOTOGRAPHERS,</span>{" "}
            <span>VIDEOGRAPHERS</span>{" "}
            <span className="text-primary">&amp; EDITORS</span>
          </h1>
          <p className="mt-6 max-w-[48ch] text-muted-foreground">
            Browse photographers, videographers and editors. Send a brief, then hear from them on WhatsApp if they accept. You pay them directly.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href={photo.href} className="editorial-action bg-primary text-primary-foreground">
              Browse photographers <ArrowUpRight size={18} aria-hidden />
            </Link>
            <div className="flex flex-wrap items-center gap-x-5">
              {otherRoles.map((role) => (
                <Link key={role.slug} href={role.href} className="inline-flex min-h-11 items-center text-sm font-semibold hover:text-primary">{role.label}</Link>
              ))}
            </div>
          </div>
          <Link href="/start" className="mt-2 hidden min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground lg:inline-flex">List your work</Link>
        </div>
        {lead ? (
          <div className="relative min-w-0 lg:col-span-5">
            <FramePreview frames={[lead]} aspect="aspect-[3/2] lg:aspect-[4/5]" sizes="(min-width: 1024px) 38vw, 92vw" priority />
            {second && (
              <div className="absolute bottom-12 -left-12 hidden w-[32%] border-4 border-background bg-background lg:block">
                <FramePreview frames={[second]} aspect="aspect-square" sizes="13vw" />
              </div>
            )}
          </div>
        ) : (
          <div className="grid min-h-32 place-content-center border-y border-line lg:col-span-5 lg:aspect-[4/5]" aria-hidden>
            <span className="editorial-meta text-primary">{firstCity.name} / {secondCity.name}</span>
          </div>
        )}
      </section>

      <section className="border-y border-line bg-card">
        <div className="editorial-shell grid gap-5 py-7 md:grid-cols-[1fr_auto] md:items-center lg:py-9">
          <div>
            <p className="editorial-meta text-primary">For creators</p>
            <h2 className="editorial-title mt-2">Keep 100% of the job.</h2>
            <p className="mt-3 text-muted-foreground">
              <span className="editorial-meta mr-2 whitespace-nowrap font-semibold uppercase text-primary">0% commission</span>{" "}
              {PLAN_COPY.short} Briefs go straight to your inbox.
            </p>
          </div>
          <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-4">
            <Link href="/start" className="editorial-action w-full bg-primary text-primary-foreground sm:w-auto">
              List your work <ArrowUpRight size={18} aria-hidden />
            </Link>
            <Link href="/list" className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-semibold underline underline-offset-4 hover:text-primary">Plans &amp; details</Link>
          </div>
        </div>
      </section>

      <CityLine />
      <ContactSheetStory frames={storyFrames} />
      <CategoryChooser entries={entries} />
      {entries.some(({ creator }) => creator) && (
        <section className="editorial-shell editorial-spread">
          <h2 className="editorial-title mb-6">Fresh on the sheet</h2>
          <ul className="divide-y divide-line border-y border-line">
            {entries.filter(({ creator }, index) => creator && entries.findIndex((entry) => entry.creator?.id === creator.id) === index).map(({ category, creator }) => creator && (
              <li key={creator.id}>
                <Link href={creator.handle ? `/@${creator.handle}` : `/creators/${creator.id}${category.mode === "edit" ? "?tab=edit" : category.medium === "video" ? "?from=videographers" : ""}`} className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-2 hover:text-primary">
                  <span className="text-xl font-bold">{creator.full_name}</span>
                  <span className="editorial-meta flex items-center gap-3">{category.label} <ArrowUpRight size={16} aria-hidden /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
