"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowUpRight, BadgeCheck, Globe, Plus, Share2, Star } from "lucide-react";
import { NOT_TAKING_BOOKINGS } from "@/lib/plans";
import { SendBriefDialog } from "@/components/inquiry/send-brief-dialog";
import { creatorPhotoTransitionName } from "@/components/creators/creator-card";
import { Counter } from "@/components/showcase/counter";
import { Lightbox, type LightboxState } from "@/components/showcase/lightbox";
import { Magnetic } from "@/components/showcase/magnetic";
import { ShareSheet } from "@/components/showcase/share-sheet";
import { shootMediaOf } from "@/lib/categories";
import { chaptersFor, deliveryPromise, faqFor, LIST_CTA, splitFor, yearsActive } from "@/lib/cv";
import { addDays, isAvailabilityStale, isBusy, isoDay, nextFreeDays, shortDay, STALE_AVAILABILITY_LABEL } from "@/lib/busy-dates";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { instagramUrl, parseInstagram, parseWebsite, parseWorkLink } from "@/lib/links";
import { duration, ease, spring } from "@/lib/motion";
import { packagesForMode } from "@/lib/pricing";
import { coverForMode } from "@/lib/portfolio";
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

/** Per-letter staggered reveal for the big name. */
function StaggerText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {text.split(" ").map((word, wi, arr) => (
        <span key={wi} className="inline-block overflow-hidden pb-[0.06em] align-bottom" aria-hidden>
          {word.split("").map((ch, ci) => (
            <motion.span
              key={ci}
              className="inline-block will-change-transform"
              initial={{ y: "105%" }}
              animate={{ y: "0%" }}
              transition={{ ...spring.sheet, delay: delay + (wi * 6 + ci) * 0.025 }}
            >
              {ch}
            </motion.span>
          ))}
          {wi < arr.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  );
}

/** Section heading with a fade-up + blur reveal. */
function SectionHead({ k, title }: { k: string; title: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: duration.slow, ease: ease.out }}
      className="mb-8 flex items-end justify-between gap-4 border-b border-border pb-3 sm:mb-12"
    >
      <h2 className="display-xl text-5xl sm:text-7xl">{title}</h2>
      <span className="frame-no shrink-0">{k}</span>
    </motion.div>
  );
}

/** Photo with scroll parallax (transform only). */
function ParallaxPhoto({
  src,
  layoutId,
  className,
  depth = 40,
  onOpen,
  sizes,
  priority,
}: {
  src: string;
  layoutId: string;
  className?: string;
  depth?: number;
  onOpen: () => void;
  sizes: string;
  priority?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [depth, -depth]);
  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onOpen}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      className={cn("group relative block w-full overflow-hidden rounded-xl bg-secondary", className)}
      aria-label="Open photo"
    >
      <motion.div layoutId={reduce ? undefined : layoutId} transition={spring.sheet} className="absolute inset-0">
        <motion.div style={reduce ? undefined : { y, scale: 1.18 }} className="absolute inset-0">
          <Image src={src} alt="" fill sizes={sizes} priority={priority} className="select-none object-cover transition-[filter] duration-300 group-hover:brightness-110" {...noSave} />
        </motion.div>
      </motion.div>
    </motion.button>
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
  const reduce = useReducedMotion();
  const date = chapter.date
    ? new Date(chapter.date + (chapter.date.length === 7 ? "-01" : "")).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
    : null;
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
      <div className="lg:sticky lg:top-20 lg:h-fit">
        <motion.div
          initial={reduce ? false : { opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: duration.slow, ease: ease.out }}
        >
          <p className="frame-no">CHAPTER {String(index + 1).padStart(2, "0")}</p>
          <h3 className="display-xl mt-2 text-5xl sm:text-6xl">{chapter.title}</h3>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-foreground/55">
            {[chapter.venue, date].filter(Boolean).join(" · ")}
          </p>
          {chapter.note && <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-foreground/70">{chapter.note}</p>}
          <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{chapter.images.length} frames · tap to view</p>
        </motion.div>
      </div>
      <div className="grid grid-cols-6 gap-2 sm:gap-3">
        {chapter.images.map((src, i) => {
          const span =
            i % 5 === 0 ? "col-span-6 aspect-[16/10]" : i % 5 === 3 ? "col-span-6 sm:col-span-4 aspect-[4/3]" : i % 5 === 4 ? "col-span-6 sm:col-span-2 aspect-[3/4]" : "col-span-3 aspect-[4/5]";
          return (
            <ParallaxPhoto
              key={src + i}
              src={src}
              layoutId={`ch-${chapter.id}-${i}`}
              className={span}
              depth={i % 2 ? 28 : 48}
              onOpen={() => onOpen(i)}
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
          );
        })}
      </div>
    </section>
  );
}

function Timeline({ entries }: { entries: { year: number; title: string; detail?: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 50%"] });
  return (
    <div ref={ref} className="relative pl-6 sm:pl-10">
      <div className="absolute bottom-0 left-0 top-0 w-[2px] bg-foreground/10" />
      <motion.div
        style={reduce ? undefined : { scaleY: scrollYProgress }}
        className="absolute bottom-0 left-0 top-0 w-[2px] origin-top bg-primary"
      />
      <ol className="space-y-10">
        {entries.map((e, i) => (
          <motion.li
            key={i}
            initial={reduce ? false : { opacity: 0, y: 20, filter: "blur(6px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: duration.slow, ease: ease.out }}
            className="relative"
          >
            <span className="absolute -left-[31px] top-2 h-3 w-3 border-2 border-primary bg-background sm:-left-[47px]" />
            <p className="display-xl text-4xl text-primary sm:text-5xl">{e.year}</p>
            <p className="mt-1 text-lg font-bold uppercase [font-stretch:75%]">{e.title}</p>
            {e.detail && <p className="text-[15px] text-foreground/65">{e.detail}</p>}
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function SplitBar({ total, parts }: { total: number; parts: { label: string; percent: number; when: string }[] }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="flex h-14 w-full gap-1">
        {parts.map((p, i) => (
          <motion.div
            key={i}
            style={{ width: `${p.percent}%` }}
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ ...spring.sheet, delay: i * 0.12 }}
            className={cn("flex origin-left items-end p-2 font-mono text-[11px] font-semibold", i === parts.length - 1 ? "bg-primary text-primary-foreground" : "bg-foreground/[0.08] text-foreground")}
          >
            {p.percent}%
          </motion.div>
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
}: {
  creator: CreatorCardModel;
  reviews: Review[];
  url: string;
  acceptingBriefs: boolean;
  isDemo: boolean;
}) {
  const reduce = useReducedMotion();
  const mode = hasService(creator, "shoot") ? "shoot" : "edit";
  const price = displayPriceForMode(creator, mode);
  const hero = coverForMode(creator, mode);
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
  const area = creator.sub_regions.slice(0, 2).join(" · ") || creator.cities.join(", ");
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
  const [loadedHero, setLoadedHero] = useState<string>();
  const showHero = hero && hero !== failedHero;
  const initials = creator.full_name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("");

  // Pinned hero: full-bleed photo scales + crops into a framed gallery tile.
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: hp } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroScale = useTransform(hp, [0, 0.7], [1, 0.72]);
  const heroRadius = useTransform(hp, [0, 0.7], [0, 4]);
  const heroImgScale = useTransform(hp, [0, 0.7], [1.08, 1]);
  const nameY = useTransform(hp, [0, 0.6], [0, -80]);
  const nameOpacity = useTransform(hp, [0.35, 0.65], [1, 0]);
  const dim = useTransform(hp, [0, 0.7], [0.55, 0.15]);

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
      {/* Minimal chrome: tiny mark + share */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-3 mix-blend-difference sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.2em] text-paper">ROLLR</Link>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-paper motion-safe:active:scale-[0.97]"
        >
          <Share2 className="h-3.5 w-3.5" /> Share
        </button>
      </div>

      {/* ── 1. Pinned hero ─────────────────────────────── */}
      <div ref={heroRef} className={cn("relative", reduce ? "" : "h-[190svh]")}>
        <div className={cn("top-0 flex h-[100svh] items-center justify-center overflow-hidden", reduce ? "relative" : "sticky")}>
          <motion.div
            style={reduce ? undefined : { scale: heroScale, borderRadius: heroRadius }}
            className="absolute inset-0 overflow-hidden bg-line will-change-transform"
          >
            <motion.div
              style={{ ...(reduce ? {} : { scale: heroImgScale }), viewTransitionName: creatorPhotoTransitionName(creator.id) }}
              className="absolute inset-0"
            >
              {showHero && (
                <Image src={hero} alt={`${creator.full_name} — featured work`} fill priority sizes="100vw"
                  unoptimized={isDemo && hero.startsWith("https://images.unsplash.com/")}
                  className="select-none object-cover" onLoad={() => setLoadedHero(hero)}
                  onError={() => setFailedHero(hero)} {...noSave} />
              )}
            </motion.div>
            <motion.div style={reduce ? { opacity: 0.5 } : { opacity: dim }} className="absolute inset-0 bg-black" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
            {(!showHero || loadedHero !== hero) && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-line">
                <div className="absolute inset-x-6 bottom-[40%] top-[12%] grid place-items-center rounded-xl border border-paper/20 bg-paper/5 sm:inset-x-16">
                  <span className="display-xl text-[clamp(4rem,16vw,12rem)] leading-none text-paper/45">{initials}</span>
                </div>
              </div>
            )}
          </motion.div>

          <motion.div
            style={reduce ? undefined : { y: nameY, opacity: nameOpacity }}
            className="relative z-10 flex h-full w-full flex-col justify-end px-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-12"
          >
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: duration.slow, ease: ease.out, delay: 0.1 }}
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary"
            >
              {role}{area && ` · ${area}`}
              {years ? ` · ${years} yrs` : ""}
            </motion.p>
            <h1 className="display-xl mt-2 text-[17vw] leading-[0.82] text-paper sm:text-[12vw] lg:text-[10.5vw]">
              <StaggerText text={creator.full_name} delay={0.15} />
            </h1>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: duration.slow, ease: ease.out, delay: 0.55 }}
              className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="space-y-2">
                <p className="max-w-md text-[15px] text-paper/80">{creator.tagline}</p>
                <p className="font-mono text-sm text-paper">
                  {price > 0 ? <>Starts from <span className="text-primary">{formatPriceInr(price)}</span></> : "Price on request"}
                </p>
                {(stale || (acceptingBriefs && nextFree.length > 0)) && (
                  <p className="font-mono text-[11px] uppercase tracking-wider text-paper/60">
                    {stale ? STALE_AVAILABILITY_LABEL : `Next free: ${nextFree.map(shortDay).join(" · ")}`}
                  </p>
                )}
              </div>
              {acceptingBriefs ? (
                <Magnetic className="w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => openBrief()}
                    className="h-14 w-full rounded-md bg-primary px-8 text-base font-bold text-primary-foreground transition-transform duration-200 active:scale-[0.97] sm:w-auto"
                  >
                    {ctaLabel}
                  </button>
                </Magnetic>
              ) : (
                <p className="text-sm text-paper">{NOT_TAKING_BOOKINGS}</p>
              )}
            </motion.div>
          </motion.div>
        </div>
      </div>

      <div className="page-shell space-y-28 pb-32 sm:space-y-40">
        {/* ── 2. Known for + counters ─────────────────────── */}
        <section className="pt-8">
          <p className="frame-no">KNOWN FOR</p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
            {known.map((k, i) => (
              <motion.li
                key={k}
                initial={reduce ? false : { opacity: 0, y: 30, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: 0.8 }}
                transition={{ duration: duration.slow, ease: ease.out, delay: i * 0.07 }}
                className="display-xl text-[13vw] leading-[0.9] sm:text-7xl lg:text-8xl"
              >
                {k}
                {i < known.length - 1 && <span className="text-primary">.</span>}
              </motion.li>
            ))}
          </ul>
          <dl className="mt-14 grid grid-cols-2 gap-6 border-t border-border pt-6 sm:grid-cols-4">
            {years ? (
              <div><dt className="frame-no">YEARS</dt><dd className="display-xl text-6xl"><Counter to={years} /></dd></div>
            ) : null}
            <div><dt className="frame-no">RATING</dt><dd className="display-xl text-6xl">{creator.review_count > 0 ? <Counter to={creator.rating} decimals={1} /> : "New"}</dd></div>
            <div><dt className="frame-no">VERIFIED REVIEWS</dt><dd className="display-xl text-6xl"><Counter to={creator.review_count} /></dd></div>
            <div><dt className="frame-no">FRAMES HERE</dt><dd className="display-xl text-6xl"><Counter to={chapters.reduce((a, c) => a + c.images.length, 0)} /></dd></div>
          </dl>
        </section>

        {/* ── 3. Selected work as chapters ─────────────────── */}
        <section>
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
        </section>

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
                    <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-[12px] text-foreground/70">
                      {creator.cv.gear.map((g) => <li key={g} className="border-b border-border py-2">{g}</li>)}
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
            <SectionHead k="03" title="References" />
            <div className="grid gap-6 md:grid-cols-2">
              {reviews.map((r, i) => (
                <motion.figure
                  key={r.id}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: duration.slow, ease: ease.out, delay: i * 0.08 }}
                  className="border-t-2 border-foreground pt-5"
                >
                  <div className="flex text-primary">{Array.from({ length: r.rating }).map((_, j) => <Star key={j} className="h-4 w-4 fill-current" />)}</div>
                  <blockquote className="mt-3 text-xl leading-snug sm:text-2xl">“{r.body}”</blockquote>
                  <figcaption className="mt-4 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-foreground/60">
                    {r.client_name}
                    {r.verified && (
                      <span className="inline-flex items-center gap-1 border border-primary px-2 py-0.5 text-primary">
                        <BadgeCheck className="h-3.5 w-3.5" /> Booked through ROLLR
                      </span>
                    )}
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          </section>
        )}

        {/* ── 6. Price list ─────────────────────── */}
        <section>
          <SectionHead k="04" title="Price list" />
          <ul>
            {packages.map((p, i) => (
              <motion.li
                key={p.id}
                initial={reduce ? false : { opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.8 }}
                transition={{ duration: duration.base, ease: ease.out, delay: i * 0.05 }}
                className="flex items-baseline gap-3 border-b border-border py-5"
              >
                <span className="text-xl font-bold uppercase [font-stretch:75%] sm:text-2xl">{p.name}</span>
                <span className="hidden flex-1 border-b border-dotted border-foreground/25 sm:block" />
                <span className="ml-auto shrink-0 font-mono text-lg">
                  <span className="mr-2 text-[11px] uppercase tracking-wider text-foreground/50">from</span>
                  {p.price > 0 ? formatPriceInr(p.price) : "On request"}
                </span>
              </motion.li>
            ))}
          </ul>
          {creator.pricing_notes && <p className="mt-4 max-w-xl text-sm text-foreground/60">{creator.pricing_notes}</p>}
          {acceptingBriefs && <p className="mt-4 text-sm text-foreground/70">You’ll get a final quote after your brief. You pay {creator.full_name.split(" ")[0]} directly.</p>}
        </section>

        {/* ── 7. Availability strip ─────────────────────── */}
        {acceptingBriefs && <section>
          <SectionHead k="05" title="Availability" />
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
            {strip.map((d, i) => {
              const busy = isBusy(creator.busy_dates, d);
              const [wd, rest] = shortDay(d).split(", ");
              return (
                <motion.button
                  key={d}
                  type="button"
                  disabled={busy}
                  onClick={() => openBrief(d)}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: duration.base, ease: ease.out, delay: (i % 7) * 0.03 }}
                  whileTap={busy || reduce ? undefined : { scale: 0.95 }}
                  className={cn(
                    "flex h-20 w-16 shrink-0 flex-col justify-between rounded-md border p-2 text-left sm:w-auto",
                    busy ? "cursor-not-allowed border-border text-muted-foreground" : "border-foreground/25 hover:border-primary hover:bg-primary hover:text-primary-foreground"
                  )}
                  aria-label={`${shortDay(d)} — ${busy ? "booked" : stale ? "ask about this date" : "free, send a brief for this date"}`}
                >
                  <span className="font-mono text-[10px] uppercase">{wd}</span>
                  <span className={cn("text-lg font-bold [font-stretch:75%]", busy && "line-through decoration-grease decoration-2")}>{rest}</span>
                </motion.button>
              );
            })}
          </div>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-foreground/50">
            {stale ? "Tap a date to ask about it." : "Tap a free day to send a brief for it."} Struck-through days are booked.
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
            <p className="mt-3 text-xs text-foreground/50">Suggested split on a {price > 0 ? formatPriceInr(price) : ""} booking. Agreed with {creator.full_name.split(" ")[0]} before you pay anything.</p>
          </div>
        </section>

        {/* ── 9. Links ─────────────────────── */}
        {(ig || site) && (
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
                    <motion.span aria-hidden animate={{ rotate: open ? 45 : 0 }} transition={spring.snappy} className="shrink-0 text-primary">
                      <Plus className="size-6" />
                    </motion.span>
                  </button>
                  <motion.div
                    initial={false}
                    animate={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
                    transition={{ duration: duration.base, ease: ease.out }}
                    className="grid"
                  >
                    <p className="overflow-hidden pb-5 text-[15px] text-foreground/70">{f.a}</p>
                  </motion.div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ── 11. Contact ─────────────────────── */}
        {acceptingBriefs && <section className="text-center">
          <p className="frame-no">CONTACT</p>
          <h2 className="display-xl mx-auto mt-3 max-w-[12ch] text-6xl sm:text-8xl">Got a date? Send a brief.</h2>
          <p className="mx-auto mt-4 max-w-md text-[15px] text-foreground/65">
            If {creator.full_name.split(" ")[0]} can take it, they WhatsApp you. Your number stays private until then.
          </p>
          <Magnetic className="mt-8 inline-block" strength={20}>
            <button type="button" onClick={() => openBrief()} className="h-16 rounded-md bg-primary px-10 text-lg font-bold text-primary-foreground active:scale-[0.97]">
              Send brief
            </button>
          </Magnetic>
        </section>}
      </div>

      <footer className="border-t border-border py-6 text-center">
        <Link href="/list" className="font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/50 hover:text-foreground">
          {LIST_CTA} →
        </Link>
      </footer>

      {/* Mobile sticky CTA after the hero */}
      {acceptingBriefs && (
        <>
          <MobileStickyCta progress={hp} price={price} onClick={() => openBrief()} label={ctaLabel} reduce={Boolean(reduce)} />
          <SendBriefDialog creator={creator} open={briefOpen} onOpenChange={setBriefOpen} presetEventDate={briefDate} surface={mode} />
        </>
      )}
      <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} url={url} handle={creator.handle ?? creator.id} name={creator.full_name} line={[role, area].filter(Boolean).join(", ")} />
      <Lightbox state={lb} onClose={() => setLb(null)} onIndex={(i) => setLb((s) => (s ? { ...s, index: i } : s))} />
    </div>
  );
}

function MobileStickyCta({
  progress,
  price,
  onClick,
  label,
  reduce,
}: {
  progress: MotionValue<number>;
  price: number;
  onClick: () => void;
  label: string;
  reduce: boolean;
}) {
  const y = useTransform(progress, [0.6, 0.8], [100, 0]);
  return (
    <motion.div
      style={reduce ? undefined : { y }}
      className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:hidden"
    >
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] uppercase tracking-wider text-foreground/50">Starts from</p>
        <p className="font-mono text-sm text-primary">{price > 0 ? formatPriceInr(price) : "On request"}</p>
      </div>
      <button type="button" onClick={onClick} className="h-12 rounded-md bg-primary px-6 font-bold text-primary-foreground active:scale-[0.97]">
        {label}
      </button>
    </motion.div>
  );
}
