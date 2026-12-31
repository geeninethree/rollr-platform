import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ListingPlanOptions } from "@/components/discover/listing-plan-options";
import { CategoryChooser } from "@/components/discover/category-chooser";
import { ContactSheetStory } from "@/components/discover/contact-sheet-story";
import { FreshFilmstrip } from "@/components/discover/fresh-filmstrip";
import { HomeHeroMedia } from "@/components/discover/home-hero-media";
import { Magnetic } from "@/components/showcase/magnetic";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { DIRECTORY_CATEGORIES, matchesCategory } from "@/lib/categories";
import { CITIES } from "@/lib/cities";
import { PLAN_COPY } from "@/lib/plans";
import { creatorProfileHref, portfolioFrameUrls } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";

function homePhotography(creators: CreatorCardModel[]) {
  const entries = DIRECTORY_CATEGORIES.flatMap((category) => creators
    .filter((creator) => matchesCategory(creator, category))
    .map((creator) => ({
      creator, category, urls: portfolioFrameUrls(creator, category.mode),
      href: creatorProfileHref(creator, category.mode, category.medium),
    })));
  const covers = new Set(entries.map(({ urls }) => urls[0]));
  const selected = new Set<string>();
  const authors = new Set<string>();
  const hero = [];

  for (const category of DIRECTORY_CATEGORIES) {
    const candidates = entries.filter((item) => item.category === category && !authors.has(item.creator.id));
    const entry = candidates.find(({ urls }) => urls.some((url) => !covers.has(url) && !selected.has(url)))
      ?? candidates.find(({ urls }) => urls.some((url) => !selected.has(url)));
    if (!entry) continue;
    const src = entry.urls.find((url) => !covers.has(url) && !selected.has(url))
      ?? entry.urls.find((url) => !selected.has(url));
    if (!src) continue;
    selected.add(src);
    authors.add(entry.creator.id);
    hero.push({ src, caption: entry.creator.full_name, isSample: entry.creator.is_sample, href: entry.href });
  }

  for (const { creator, urls, href } of entries) {
    if (hero.length >= 3) break;
    const src = urls.find((url) => !covers.has(url) && !selected.has(url)) ?? urls.find((url) => !selected.has(url));
    if (!src) continue;
    selected.add(src);
    hero.push({ src, caption: creator.full_name, isSample: creator.is_sample, href });
  }

  const heroPhotos = Array.from(selected);
  const discoveryPhotos = new Set(DIRECTORY_CATEGORIES.flatMap((category) =>
    entries.filter((entry) => entry.category === category).slice(0, 3)
      .flatMap(({ urls }) => urls.filter((url) => !selected.has(url)).slice(0, 4))));
  const recent = [...entries].sort((a, b) => (Date.parse(b.creator.published_at ?? "") || 0) - (Date.parse(a.creator.published_at ?? "") || 0));
  const freshAuthors = new Set<string>();
  const fresh = [];
  for (const { creator, category, urls, href } of recent) {
    if (freshAuthors.has(creator.id)) continue;
    const src = urls.find((url) => !selected.has(url) && !discoveryPhotos.has(url)) ??
      urls.find((url) => !selected.has(url) && !covers.has(url));
    if (!src) continue;
    selected.add(src);
    freshAuthors.add(creator.id);
    fresh.push({ src, caption: creator.full_name, isSample: creator.is_sample, label: category.singular, href });
    if (fresh.length >= 9) break;
  }
  return { hero, reservedPhotos: [...heroPhotos, ...fresh.map(({ src }) => src)], fresh };
}

export function HomeView({ creators }: { creators: CreatorCardModel[] }) {
  const { hero, reservedPhotos, fresh } = homePhotography(creators);

  return (
    <>
      <section className="editorial-shell grid items-center gap-4 pb-7 pt-8 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-1 lg:py-10">
        <div className="home-cover-copy min-w-0 [container-type:inline-size] lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <p className="cover-detail editorial-meta mb-3 flex flex-wrap gap-x-2 gap-y-1 font-semibold">
            <span>{CITIES.map(({ name }) => name).join(" / ")}</span>
            <span className="text-primary">No middlemen, zero commission</span>
          </p>
          <h1 className="cover-title">
            <span><span>PHOTOGRAPHERS,</span></span>{" "}
            <span><span>VIDEOGRAPHERS</span></span>{" "}
            <span><span>&amp; EDITORS</span></span>
          </h1>
          <p className="cover-detail cover-subcopy mt-4 max-w-[36ch] text-paper-dim">
            Find work you like and send an enquiry. If they accept, they’ll message you on WhatsApp. Their number stays private.
          </p>
          <div className="cover-detail cover-actions mt-4">
            <Magnetic>
              <Link href="#browse-by-craft" className="editorial-action bg-primary text-primary-foreground hover:bg-primary/90">
                Browse work <ArrowUpRight size={18} aria-hidden />
              </Link>
            </Magnetic>
          </div>
        </div>
        {hero.length > 0 && <HomeHeroMedia frames={hero} />}
      </section>

      <CategoryChooser creators={creators} reservedPhotos={reservedPhotos} />
      {fresh.length > 0 && <FreshFilmstrip frames={fresh} />}
      <ContactSheetStory />

      <section aria-labelledby="home-listing-title" className="border-y border-line bg-card">
        <EditorialReveal className="editorial-shell grid gap-5 py-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <h2 id="home-listing-title" className="editorial-title text-balance">
              Keep <span className="font-mono">100%</span> of the job.
            </h2>
            <p className="mt-3 text-paper-dim">{PLAN_COPY.promise}</p>
            <p className="mt-2 text-paper-dim">{PLAN_COPY.listing}</p>
            <ListingPlanOptions className="mt-4" />
          </div>
          <div className="justify-self-start">
            <Magnetic>
              <Link href="/list" className="editorial-action bg-primary text-primary-foreground hover:bg-primary/90">
                List your work <ArrowUpRight size={18} aria-hidden />
              </Link>
            </Magnetic>
          </div>
        </EditorialReveal>
      </section>
    </>
  );
}
