"use client";

import { SampleProfileLabel } from "@/components/creators/sample-profile-label";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { editorial, spring } from "@/lib/motion";
import { ReelPreview } from "@/components/portfolio/reel-preview";
import { GradeComparison } from "@/components/portfolio/grade-comparison";
import { cn } from "@/lib/utils";

export type PreviewFrame = { src: string; caption: string; href?: string; isSample?: boolean };

export function FramePreview({
  frames, aspect, sizes, priority = false, href, linkLabel, showcase = false, imageMotion, reelClips, compare = false,
}: {
  frames: PreviewFrame[];
  aspect: string;
  sizes: string;
  priority?: boolean;
  href?: string;
  linkLabel?: string;
  showcase?: boolean;
  reelClips?: string[];
  compare?: boolean;
  imageMotion?: { y: MotionValue<string>; scale: MotionValue<number> };
}) {
  const reduce = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const [failed, setFailed] = useState<number[]>([]);
  const target = useRef(0);
  const request = useRef(0);
  const hover = useRef<{ timer: number; bounds: DOMRect; index: number } | null>(null);
  const duration = showcase ? editorial.heroSwap : current === 0 ? editorial.coverReturn : editorial.scrubSwap;
  const frame = frames[current];
  const multiple = frames.length > 1;
  const ticket = request.current;

  useEffect(() => () => window.clearTimeout(hover.current?.timer), []);
  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), duration * 1000 + 60);
    return () => window.clearTimeout(timer);
  }, [current, duration, previous]);

  function select(index: number) {
    if (failed.includes(index) || target.current === index) return;
    target.current = index;
    request.current += 1;
    if (index === current) {
      setPending(null);
    } else if (index === previous) {
      setPrevious(reduce || compare ? null : current);
      setCurrent(index);
      setPending(null);
    } else {
      setPending(index);
    }
  }

  function fail(index: number) {
    setFailed((items) => items.includes(index) ? items : [...items, index]);
    if (target.current === index) {
      target.current = current;
      setPending(null);
    }
  }

  function segment(event: PointerEvent, bounds: DOMRect) {
    const position = (event.clientX - bounds.left) / bounds.width;
    return Math.min(frames.length - 1, Math.max(0, Math.floor(position * frames.length)));
  }

  return (
    <figure className={cn("min-w-0", showcase && "lg:contents")}>
      <div
        className={cn("media-frame group rounded-xl bg-card", aspect, showcase && "lg:col-start-6 lg:col-span-7 lg:row-start-1")}
        onPointerEnter={(event) => {
          if (showcase || reelClips || compare || !multiple || reduce || event.pointerType !== "mouse" ||
              !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const intent = { timer: 0, bounds, index: segment(event, bounds) };
          hover.current = intent;
          intent.timer = window.setTimeout(() => {
            intent.timer = 0;
            select(intent.index);
          }, editorial.scrubIntent);
        }}
        onPointerMove={(event) => {
          const intent = hover.current;
          if (!intent) return;
          intent.index = segment(event, intent.bounds);
          if (!intent.timer) select(intent.index);
        }}
        onPointerLeave={() => {
          if (!hover.current) return;
          window.clearTimeout(hover.current.timer);
          hover.current = null;
          select(0);
        }}
      >
        <motion.div className="absolute inset-0" data-hero-photo={showcase ? "" : undefined}
          style={reduce ? undefined : imageMotion}>
          {frames.map(({ src, caption }, index) => {
            const active = index === current;
            const loading = index === pending;
            if ((!active && !loading && index !== previous) || failed.includes(index)) return null;
            return (
              <div key={src} className={cn("absolute inset-0", active ? "z-[1]" : loading && "invisible")}
                aria-hidden={!active || !showcase}>
                <Image
                  src={src}
                  alt={active && showcase ? `Portfolio work by ${caption}` : ""}
                  fill
                  sizes={sizes}
                  priority={priority && index === 0}
                  loading={loading ? "eager" : undefined}
                  className={cn("object-cover", active && previous !== null && (showcase ? "showcase-cut" : "scrub-cut"), showcase && active && "showcase-drift")}
                  style={{ animationDuration: showcase ? undefined : `${duration}s`, "--showcase-cut": `${duration}s` } as React.CSSProperties}
                  onLoad={async (event) => {
                    if (!loading) return;
                    try {
                      await event.currentTarget.decode();
                      if (request.current !== ticket || target.current !== index) return;
                      setPrevious(reduce || compare ? null : current);
                      setCurrent(index);
                      setPending(null);
                    } catch {
                      if (request.current === ticket) fail(index);
                    }
                  }}
                  onError={() => fail(index)}
                />
              </div>
            );
          })}
          {(!frame || failed.includes(current)) && (
            <span className="absolute inset-0 grid place-content-center px-3 text-center editorial-meta">Portfolio preview unavailable</span>
          )}
        </motion.div>
        {href && <Link href={href} aria-label={linkLabel} className="absolute inset-0 z-[2] rounded-xl focus-visible:ring-inset" />}
        {reelClips && <ReelPreview frames={frames.map(({ src }) => src)} clips={reelClips} sizes={sizes} />}
        {compare && frame && !failed.includes(current) && <GradeComparison src={frame.src} sizes={sizes} />}
        {!showcase && multiple && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] border-t border-line bg-ink px-2.5 pb-1.5 pt-1">
            <div className="relative h-0.5 bg-line">
              <motion.span className="absolute inset-0 origin-left bg-amber"
                initial={false} animate={{ scaleX: (current + 1) / frames.length }}
                transition={reduce ? { duration: 0 } : spring.snappy} />
            </div>
            <span className="mt-1 block text-right font-mono text-xs text-paper tabular-nums" data-frame-count>
              {String(current + 1).padStart(2, "0")} / {String(frames.length).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>
      {showcase && frame && (
        <figcaption className="mt-2 flex min-h-8 flex-wrap items-center gap-x-2 editorial-meta lg:col-start-6 lg:col-span-7 lg:row-start-2" aria-live="polite">
          <span className="text-primary">{String(current + 1).padStart(2, "0")} / {String(frames.length).padStart(2, "0")}</span>
          {frame.href ? <Link href={frame.href} className="underline-offset-4 hover:text-primary hover:underline">{frame.caption}</Link> : frame.caption}
          {frame.isSample && <SampleProfileLabel />}
        </figcaption>
      )}
      {multiple && (
        <div role="group" aria-label={showcase ? "Showcase frames" : "Portfolio frames"}
          className={showcase ? "no-scrollbar flex snap-x gap-2 overflow-x-auto px-1 py-1 lg:col-start-6 lg:col-span-7 lg:row-start-3" : "flex flex-wrap border-b border-line"}>
          {frames.map(({ src, caption, isSample }, index) => (
            <button key={src} type="button"
              aria-label={showcase ? `Photo ${index + 1}, ${caption}` : `Photo ${index + 1} of ${frames.length}`}
              aria-pressed={index === current}
              disabled={failed.includes(index)}
              onClick={() => select(index)}
              onFocus={showcase ? () => select(index) : undefined}
              onPointerEnter={showcase ? (event) => { if (event.pointerType === "mouse") select(index); } : undefined}
              className={showcase
                ? "group/thumb w-[76px] shrink-0 snap-start text-left lg:w-[100px]"
                : "min-h-11 min-w-11 rounded-full font-mono text-xs text-muted-foreground hover:text-paper aria-pressed:bg-card aria-pressed:text-primary disabled:opacity-50"}
            >
              {showcase ? (
                <>
                  <span className="relative block h-12 overflow-hidden rounded-xl border border-line group-aria-pressed/thumb:border-amber lg:h-16">
                    <Image src={src} alt="" fill sizes="(min-width: 1024px) 100px, 76px" className="object-cover" />
                  </span>
                  <span className="mt-1 block truncate font-mono text-xs text-paper-dim group-aria-pressed/thumb:text-amber">{caption}</span>
                  {isSample && <SampleProfileLabel />}
                </>
              ) : String(index + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}
