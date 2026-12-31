"use client";

import { SAMPLE_PROFILE_NOTE, SAMPLE_ENQUIRY_NOTICE } from "@/lib/sample-profile";
import { SampleProfileLabel } from "@/components/creators/sample-profile-label";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, BadgeCheck, Globe, Plus, Share2, Star } from "lucide-react";
import { NOT_TAKING_BOOKINGS } from "@/lib/plans";
import { SendBriefDialog } from "@/components/inquiry/send-brief-dialog";
import { displayCity } from "@/lib/cities";
import { Lightbox, type LightboxState } from "@/components/showcase/lightbox";
import { Magnetic } from "@/components/showcase/magnetic";
import { ShareSheet } from "@/components/showcase/share-sheet";
import { ProfileRateCard } from "@/components/creators/profile-rate-card";
import { ReelPreview } from "@/components/portfolio/reel-preview";
import { GradeComparison } from "@/components/portfolio/grade-comparison";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { shootMediaOf } from "@/lib/categories";
import { chaptersFor, deliveryPromise, faqFor, LIST_CTA, splitFor, yearsActive } from "@/lib/cv";
import { addDays, isAvailabilityStale, isBusy, isoDay, nextFreeDays, shortDay, STALE_AVAILABILITY_LABEL } from "@/lib/busy-dates";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { instagramUrl, parseInstagram, parseWebsite, parseWorkLink } from "@/lib/links";
import { pressScale, spring } from "@/lib/motion";
import { packagesForMode } from "@/lib/pricing";
import { portfolioFrameUrls, portfolioVideoUrls } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  client_name: string;
  rating: number;
  body: string | null;
  created_at: string;
  verified: boolean;
};

const noSave = {
  draggable: false,
  onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
};

function SectionHead({ k, title }: { k: string; title: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4 border-b border-line pb-3 sm:mb-12">
      <h2 className="editorial-title">{title}</h2>
      <span className="editorial-meta text-primary">{k}</span>
    </div>
  );
}

function ChapterPhoto({ src, layoutId, className, onOpen }: {
  src: string;
  layoutId: string;
  className: string;
  onOpen: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <EditorialReveal curtain className={className}>
    <motion.button
      type="button"
      onClick={onOpen}
      whileTap={reduce ? undefined : { scale: pressScale }}
      className="media-frame block size-full rounded-xl bg-card"
      aria-label="Open photo"
    >
      <motion.span layoutId={reduce ? undefined : layoutId} transition={spring.sheet} className="absolute inset-0">
        <Image src={src} alt="" fill sizes="(min-width: 1024px) 62vw, 90vw" className="select-none object-cover" {...noSave} />
      </motion.span>
    </motion.button>
    </EditorialReveal>
  );
}

function ChapterScene({
  chapter,
  index,
  onOpen,
}: {
  chapter: ReturnType<typeof chaptersFor>[number];
  index: number;
  onOpen: (i: number) => void;
}) {
  const date = chapter.date
    ? new Date(chapter.date + (chapter.date.length === 7 ? "-01" : "")).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
    : null;
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
      <div>
          <p className="frame-no">CHAPTER {String(index + 1).padStart(2, "0")}</p>
          <h3 className="editorial-title mt-2 [overflow-wrap:anywhere]">{chapter.title}</h3>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-foreground/55">
            {[chapter.venue, date].filter(Boolean).join(" · ")}
          </p>
          {chapter.note && <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-foreground/70">{chapter.note}</p>}
          <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{chapter.images.length} frames · tap to view</p>
      </div>
      <div className="grid grid-cols-6 gap-2 sm:gap-3">
        {chapter.images.map((src, i) => {
          const span =
            i % 5 === 0 ? "col-span-6 aspect-[16/10]" : i % 5 === 3 ? "col-span-6 sm:col-span-4 aspect-[4/3]" : i % 5 === 4 ? "col-span-6 sm:col-span-2 aspect-[3/4]" : "col-span-3 aspect-[4/5]";
          return (
            <ChapterPhoto
              key={src + i}
              src={src}
              layoutId={`ch-${chapter.id}-${i}`}
              className={span}
              onOpen={() => onOpen(i)}
            />
          );
        })}
      </div>
    </section>
  );
}

function Timeline({ entries }: { entries: { year: number; title: string; detail?: string }[] }) {
  return (
    <div className="relative border-l border-line pl-6 sm:pl-10">
      <ol className="space-y-10">
        {entries.map((e, i) => (
          <li
            key={i}
            className="relative"
          >
            <span className="absolute -left-[31px] top-2 h-3 w-3 border-2 border-primary bg-background sm:-left-[47px]" />
            <p className="display-xl text-4xl text-primary sm:text-5xl">{e.year}</p>
            <p className="mt-1 text-lg font-bold uppercase [font-stretch:75%]">{e.title}</p>
            {e.detail && <p className="text-[15px] text-foreground/65">{e.detail}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function SplitBar({ total, parts }: { total: number; parts: { label: string; percent: number; when: string }[] }) {
  return (
    <div>
      <div className="flex h-14 w-full gap-1">
        {parts.map((p, i) => (
          <div
            key={i}
            style={{ width: `${p.percent}%` }}
            className={cn("flex origin-left items-end p-2 font-mono text-[11px] font-semibold", i === parts.length - 1 ? "bg-primary text-primary-foreground" : "bg-foreground/[0.08] text-foreground")}
          >
            {p.percent}%
          </div>
        ))}
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {parts.map((p, i) => (
          <li key={i} className="text-[14px] text-foreground/75">
            <span className="block font-bold uppercase text-foreground [font-stretch:75%]">{p.label}</span>
            {total > 0 ? `${formatPriceInr(Math.round((total * p.percent) / 100))} ` : `${p.percent}% `}
            {p.when}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Showcase({
  creator,
  reviews,
  url,
  acceptingBriefs,
  isDemo,
  initialTab,
}: {
  creator: CreatorCardModel;
  reviews: Review[];
  url: string;
  acceptingBriefs: boolean;
  isDemo: boolean;
  initialTab?: "shoot" | "edit";
}) {
  const mode = initialTab && hasService(creator, initialTab) ? initialTab : hasService(creator, "shoot") ? "shoot" : "edit";
  const price = displayPriceForMode(creator, mode);
  const frames = portfolioFrameUrls(creator, mode).slice(0, 6);
  const hero = frames[0];
  const sizes = "(min-width: 1024px) 55vw, 92vw";
  const chapters = useMemo(() => chaptersFor(creator), [creator]);
  const videos = creator.works.flatMap((work) => {
    const url = work.media_type === "video" ? parseWorkLink(work.video_url) : null;
    return url ? [{ id: work.id, title: work.title || "Watch video", url }] : [];
  });
  const showreel = parseWorkLink(creator.links.showreel_url);
  const packages = packagesForMode(creator.pricing_packages, mode).filter((p) => p.name.trim());
  const years = yearsActive(creator.cv);
  const media = shootMediaOf(creator);
  const role =
    mode === "edit"
      ? "Editor"
      : [media.includes("photo") && "Photographer", media.includes("video") && "Videographer"].filter(Boolean).join(" & ") +
        (creator.service_modes.includes("edit") ? " · edits too" : "");
  const area = creator.sub_regions.slice(0, 2).map(displayCity).join(" · ") || creator.cities.map(displayCity).join(", ");
  const ig = parseInstagram(creator.instagram_handle ?? creator.links.instagram_url);
  const site = parseWebsite(creator.website_url ?? creator.links.portfolio_url);
  const split = splitFor(creator);
  const faq = faqFor(creator);
  const known = creator.cv?.known_for?.length ? creator.cv.known_for : mode === "edit" ? creator.edit_specialties ?? [] : creator.categories;

  const [briefOpen, setBriefOpen] = useState(false);
  const [briefDate, setBriefDate] = useState<string | undefined>();
  const [shareOpen, setShareOpen] = useState(false);
  const [lb, setLb] = useState<LightboxState>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [failedHero, setFailedHero] = useState<string>();
  const showHero = hero && hero !== failedHero;
  const initials = creator.full_name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("");

  const ctaRef = useRef<HTMLButtonElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  useEffect(() => {
    const button = ctaRef.current;
    if (!button || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowStickyCta(!entry.isIntersecting && entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 64));
    }, { rootMargin: "-64px 0px 0px" });
    observer.observe(button);
    return () => observer.disconnect();
  }, [acceptingBriefs]);

  const [today] = useState(() => new Date());
  const strip = Array.from({ length: 21 }, (_, i) => isoDay(addDays(today, i + 1)));
  const stale = isAvailabilityStale(creator.availability_confirmed_at, today.getTime());
  const nextFree = stale ? [] : nextFreeDays(creator.busy_dates, 3, { weekendsOnly: true, from: today });

  const openBrief = (date?: string) => {
    setBriefDate(date);
    setBriefOpen(true);
  };

  const ctaLabel = "Check availability";

  return (
    <div className="relative">
      <header className="sticky top-0 z-40 border-b border-line bg-background">
        <div className="editorial-shell flex h-16 items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center editorial-meta hover:text-primary">← ROLLR</Link>
          <button type="button" onClick={() => setShareOpen(true)} className="inline-flex min-h-11 items-center gap-2 editorial-meta hover:text-primary">
            <Share2 size={16} aria-hidden /> Share
          </button>
        </div>
      </header>

      <section className="editorial-shell grid gap-6 pb-14 pt-6 lg:grid-cols-12 lg:items-center lg:py-16">
        <figure className="min-w-0 lg:col-span-7">
          <EditorialReveal curtain mount>
          <div className="media-frame aspect-[4/3] rounded-xl bg-card">
            {showHero ? (
              <Image src={hero} alt={`${creator.full_name} — featured work`} fill priority
                sizes={sizes}
                unoptimized={isDemo && hero.startsWith("https://images.unsplash.com/")}
                className="select-none object-cover" onError={() => setFailedHero(hero)} {...noSave} />
            ) : (
              <div className="grid h-full place-items-center" aria-hidden>
                <span className="profile-title text-muted-foreground">{initials}</span>
              </div>
            )}
            {mode === "shoot" && media.includes("video") && (
              <ReelPreview frames={frames} clips={portfolioVideoUrls(creator)} sizes={sizes} unoptimized={isDemo} />
            )}
            {mode === "edit" && showHero && <GradeComparison src={hero} sizes={sizes} unoptimized={isDemo} />}
          </div>
          </EditorialReveal>
          {showHero && <figcaption className="mt-3 editorial-meta">Featured work · {creator.full_name}</figcaption>}
        </figure>
        <EditorialReveal mount delay={0.12} className="min-w-0 lg:col-span-5">
          <p className="editorial-meta text-primary">{role}{area && ` · ${area}`}</p>
          <h1 className="profile-title mt-3">{creator.full_name}</h1>
          {creator.is_sample && (
            <div className="mt-3 space-y-2">
              <SampleProfileLabel />
              <p className="text-paper-dim">{SAMPLE_PROFILE_NOTE}</p>
            </div>
          )}
          <p className="mt-4 max-w-[48ch] text-muted-foreground">{mode === "edit" ? creator.edit_tagline ?? creator.tagline : creator.tagline}</p>
          <p className="mt-3 editorial-meta text-primary">
            {price > 0 ? `Starts from ${formatPriceInr(price)}` : "Price on request"}
          </p>
          {(!creator.is_sample && (stale || (acceptingBriefs && nextFree.length > 0))) && (
            <p className="mt-2 editorial-meta">{stale ? STALE_AVAILABILITY_LABEL : `Next free: ${nextFree.map(shortDay).join(" · ")}`}</p>
          )}
          <div className="mt-5">
            {acceptingBriefs ? (
              <Magnetic>
                <button ref={ctaRef} type="button" onClick={() => openBrief()} className="editorial-action text-primary-foreground">
                  {ctaLabel}
                </button>
              </Magnetic>
            ) : <p className="text-muted-foreground">{creator.is_sample ? SAMPLE_ENQUIRY_NOTICE : NOT_TAKING_BOOKINGS}</p>}
          </div>
        </EditorialReveal>
      </section>

      <div className="editorial-shell space-y-16 pb-28 lg:space-y-28">
        {/* ── 2. Known for + counters ─────────────────────── */}
        <section className="pt-8">
          <p className="frame-no">KNOWN FOR</p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
            {known.map((k, i) => (
              <li
                key={k}
                className="text-xl font-semibold [overflow-wrap:anywhere] sm:text-2xl"
              >
                {k}
                {i < known.length - 1 && <span className="text-primary">.</span>}
              </li>
            ))}
          </ul>
          <dl className="mt-14 grid grid-cols-2 gap-6 border-t border-border pt-6 sm:grid-cols-4">
            {years ? (
              <div><dt className="frame-no">YEARS</dt><dd className="mt-2 font-mono text-3xl">{years}</dd></div>
            ) : null}
            <div><dt className="frame-no">RATING</dt><dd className="mt-2 font-mono text-3xl">{creator.review_count > 0 ? creator.rating.toFixed(1) : "New"}</dd></div>
            <div><dt className="frame-no">{creator.is_sample ? "SAMPLE REVIEWS" : "VERIFIED REVIEWS"}</dt><dd className="mt-2 font-mono text-3xl">{creator.review_count}</dd></div>
            <div><dt className="frame-no">FRAMES HERE</dt><dd className="mt-2 font-mono text-3xl">{chapters.reduce((a, c) => a + c.images.length, 0)}</dd></div>
          </dl>
        </section>

        {/* ── 3. Selected work as chapters ─────────────────── */}
        {(chapters.length > 0 || videos.length > 0 || showreel || creator.event_gallery_url) && <section>
          <SectionHead k="01" title="Selected work" />
          <div className="space-y-24 sm:space-y-36">
            {chapters.map((ch, ci) => (
              <ChapterScene key={ch.id} chapter={ch} index={ci} onOpen={(i) => setLb({ group: `ch-${ch.id}`, images: ch.images, index: i })} />
            ))}
          </div>
          {(videos.length > 0 || showreel) && (
            <div className="mt-8 flex flex-wrap gap-2">
              {videos.map((video) => (
                <a key={video.id} href={video.url} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-md border border-line px-4">
                  {video.title} <ArrowUpRight className="h-4 w-4 text-primary" />
                </a>
              ))}
              {showreel && (
                <a href={showreel} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-md border border-line px-4">
                  Watch the full film <ArrowUpRight className="h-4 w-4 text-primary" />
                </a>
              )}
            </div>
          )}
          {creator.event_gallery_url && (
            <a href={creator.event_gallery_url} target="_blank" rel="noreferrer" className="mt-12 inline-flex items-center gap-2 border-b-2 border-primary pb-1 text-lg font-bold uppercase [font-stretch:75%]">
              See one full event gallery <ArrowUpRight className="h-5 w-5 text-primary" />
            </a>
          )}
        </section>}

        {/* ── 4. Experience ─────────────────────── */}
        {(creator.cv?.timeline?.length || creator.cv?.clients?.length || creator.cv?.gear?.length) && (
          <section>
            <SectionHead k="02" title="Experience" />
            <div className="grid gap-14 lg:grid-cols-2">
              {creator.cv?.timeline?.length ? <Timeline entries={creator.cv.timeline} /> : <div />}
              <div className="space-y-10">
                {creator.cv?.clients?.length ? (
                  <div>
                    <p className="frame-no">CLIENTS & VENUES</p>
                    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                      {creator.cv.clients.map((c) => (
                        <li key={c} className="text-2xl font-black uppercase text-foreground/80 [font-stretch:62%] sm:text-3xl">{c}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {creator.cv?.gear?.length ? (
                  <div>
                    <p className="frame-no">KIT</p>
                    <ul className="mt-3 grid grid-cols-2 gap-2 text-paper-dim">
                      {creator.cv.gear.map((g) => <li key={g} className="border-b border-line py-2 text-sm">{g}</li>)}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        )}

        {/* ── 5. References ─────────────────────── */}
        {reviews.length > 0 && (
          <section>
            <SectionHead k="03" title={creator.is_sample ? "Sample references" : "References"} />
            <div className="grid gap-6 md:grid-cols-2">
              {reviews.map((r) => (
                <figure
                  key={r.id}
                  className="border-t-2 border-foreground pt-5"
                >
                  <div className="flex text-primary">{Array.from({ length: r.rating }).map((_, j) => <Star key={j} className="h-4 w-4 fill-current" />)}</div>
                  <blockquote className="mt-3 text-xl leading-snug sm:text-2xl">“{r.body}”</blockquote>
                  <figcaption className="mt-4 flex flex-wrap items-center gap-3 font-mono text-sm uppercase tracking-wider text-paper-dim">
                    {r.client_name}
                    {!creator.is_sample && r.verified && (
                      <span className="inline-flex items-center gap-1 border border-primary px-2 py-0.5 text-primary">
                        <BadgeCheck className="h-3.5 w-3.5" /> Booked through ROLLR
                      </span>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* ── 6. Price list ─────────────────────── */}
        <section>
          <SectionHead k="04" title="Price list" />
          <ul>
            {packages.map((p) => (
              <li
                key={p.id}
                className="flex items-baseline gap-3 border-b border-border py-5"
              >
                <span className="text-xl font-bold uppercase [font-stretch:75%] sm:text-2xl">{p.name}</span>
                <span className="hidden flex-1 border-b border-dotted border-foreground/25 sm:block" />
                <span className="ml-auto shrink-0 font-mono text-lg">
                  <span className="mr-2 text-sm uppercase tracking-wider text-paper-dim">from</span>
                  {p.price > 0 ? formatPriceInr(p.price) : "On request"}
                </span>
              </li>
            ))}
          </ul>
          {packages.length === 0 && <p className="text-muted-foreground">Ask for a quote for your event.</p>}
          {creator.pricing_notes && <p className="mt-4 max-w-xl text-sm text-foreground/60">{creator.pricing_notes}</p>}
          {acceptingBriefs && <p className="mt-4 text-sm text-foreground/70">Send an enquiry for a final quote. You pay {creator.full_name.split(" ")[0]} directly.</p>}
        </section>

        {acceptingBriefs && !isDemo && creator.profile_id && (
          <ProfileRateCard creatorUserId={creator.profile_id} creatorName={creator.full_name} />
        )}

        {/* ── 7. Availability strip ─────────────────────── */}
        {acceptingBriefs && <section>
          <SectionHead k="05" title="Availability" />
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
            {strip.map((d) => {
              const busy = isBusy(creator.busy_dates, d);
              const [wd, rest] = shortDay(d).split(", ");
              return (
                <button
                  key={d}
                  type="button"
                  disabled={busy}
                  onClick={() => openBrief(d)}
                  className={cn(
                    "flex h-20 w-16 shrink-0 flex-col justify-between rounded-md border p-2 text-left sm:w-auto",
                    busy ? "cursor-not-allowed border-border text-muted-foreground" : "border-foreground/25 hover:border-primary hover:bg-primary hover:text-primary-foreground"
                  )}
                  aria-label={`${shortDay(d)} — ${busy ? "booked" : stale ? "ask about this date" : "free, send an enquiry for this date"}`}
                >
                  <span className="font-mono text-[10px] uppercase">{wd}</span>
                  <span className={cn("text-lg font-bold [font-stretch:75%]", busy && "line-through decoration-grease decoration-2")}>{rest}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 font-mono text-sm uppercase tracking-wider text-paper-dim">
            {stale ? "Tap a date to ask about it." : "Tap a free day to send an enquiry."} Struck-through days are booked.
          </p>
        </section>}

        {/* ── 8. Delivery + payment split ─────────────────────── */}
        <section className="grid gap-12 lg:grid-cols-2">
          <div>
            <p className="frame-no">DELIVERY PROMISE</p>
            <p className="display-xl mt-3 text-4xl sm:text-5xl">{deliveryPromise(creator)}</p>
          </div>
          <div>
            <p className="frame-no">HOW PAYMENT USUALLY WORKS</p>
            <div className="mt-4"><SplitBar total={price} parts={split} /></div>
            <p className="mt-3 text-base text-paper-dim">Suggested split on a {price > 0 ? formatPriceInr(price) : ""} booking. Agreed with {creator.full_name.split(" ")[0]} before you pay anything.</p>
          </div>
        </section>

        {/* ── 9. Links ─────────────────────── */}
        {!creator.is_sample && (ig || site) && (
          <section className="flex flex-wrap gap-4">
            {ig && (
              <a href={instagramUrl(ig)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-3 font-mono text-sm transition-colors hover:border-foreground">
                @{ig} <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
            {site && (
              <a href={site} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-3 font-mono text-sm transition-colors hover:border-foreground">
                <Globe className="h-4 w-4" /> {new URL(site).hostname.replace(/^www\./, "")} <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </section>
        )}

        {/* ── 10. FAQ ─────────────────────── */}
        <section>
          <SectionHead k="06" title="Questions" />
          <ul>
            {faq.map((f, i) => {
              const open = faqOpen === i;
              return (
                <li key={i} className="border-b border-border">
                  <button type="button" aria-expanded={open} onClick={() => setFaqOpen(open ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 pr-2 text-left text-lg font-bold uppercase [font-stretch:75%]">
                    <span className="min-w-0 [overflow-wrap:anywhere]">{f.q}</span>
                    <span aria-hidden className={cn("shrink-0 text-primary", open && "rotate-45")}>
                      <Plus className="size-6" />
                    </span>
                  </button>
                  {open && <p className="max-w-[65ch] pb-5 text-muted-foreground">{f.a}</p>}
                </li>
              );
            })}
          </ul>
        </section>

      </div>

      <footer className="border-t border-border px-5 py-6 text-center">
        <Link href="/list" className="inline-flex min-h-11 items-center font-mono text-sm uppercase tracking-[0.18em] text-paper-dim hover:text-foreground">
          {LIST_CTA} →
        </Link>
      </footer>

      {/* Mobile sticky CTA after the hero */}
      {acceptingBriefs && (
        <>
          {showStickyCta && (
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-background px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
              <button type="button" onClick={() => openBrief()} className="editorial-action w-full bg-primary text-primary-foreground">{ctaLabel}</button>
            </div>
          )}
          <SendBriefDialog creator={creator} open={briefOpen} onOpenChange={setBriefOpen} presetEventDate={briefDate} surface={mode} />
        </>
      )}
      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} url={url} handle={creator.handle ?? creator.id} name={creator.full_name} line={creator.is_sample ? SAMPLE_ENQUIRY_NOTICE : [role, area].filter(Boolean).join(", ")} />
      <Lightbox state={lb} onClose={() => setLb(null)} onIndex={(i) => setLb((s) => (s ? { ...s, index: i } : s))} />
    </div>
  );
}
