"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import { EditorialFrameSwap } from "@/components/ui/editorial-frame-swap";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import type { CategoryDef } from "@/lib/categories";

export function CategoryChooser({ entries }: { entries: { category: CategoryDef; frames: PreviewFrame[]; pair?: PreviewFrame[] }[] }) {
  const [active, setActive] = useState(() => Math.max(0, entries.findIndex(({ frames }) => frames.length > 0)));
  const selected = entries[active];
  const leadFrames = selected && active === 0 && selected.frames.length > 1
    ? [...selected.frames.slice(1), selected.frames[0]]
    : selected?.frames ?? [];

  return (
    <section className="editorial-shell editorial-spread border-t border-line">
      <EditorialReveal><h2 className="editorial-title mb-8">Browse by craft</h2></EditorialReveal>
      <div className="divide-y divide-line border-y border-line">
        {entries.map(({ category, frames, pair }, index) => (
          <article
            key={category.slug}
            data-craft-active={active === index || undefined}
            onPointerEnter={(event) => {
              if (index !== 0 && event.pointerType === "mouse" && frames.length > 0) setActive(index);
            }}
            className={index === 0 ? "grid gap-6 py-6 lg:grid-cols-12 lg:items-center" : "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-5 sm:gap-6"}
          >
            <div className={index === 0 ? "relative min-w-0 [container-type:inline-size] lg:col-span-5" : "relative min-w-0 [container-type:inline-size]"}>
              <span aria-hidden className="craft-indicator pointer-events-none absolute -top-2 left-0 h-px w-10 origin-left bg-primary" />
              <h3 className={index === 0 ? "craft-title craft-title-lead" : "craft-title"}>
                <Link href={category.href}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse" && frames.length > 0) setActive(index);
                  }}
                  onFocus={() => { if (frames.length > 0) setActive(index); }}
                  className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap hover:text-primary"
                >
                  {category.label} <ArrowUpRight className="size-[0.55em] shrink-0" aria-hidden />
                </Link>
              </h3>
              <p className="mt-1 max-w-sm text-muted-foreground">{category.blurb}</p>
            </div>
            {index === 0 ? (selected && leadFrames.length > 0 && (
              <div className="min-w-0 lg:col-span-7" data-craft-stage={selected.category.slug}>
                <EditorialReveal curtain>
                  <EditorialFrameSwap frameKey={selected.category.slug}>
                    <FramePreview frames={leadFrames} aspect="aspect-[3/2]" sizes="(min-width: 1440px) 775px, (min-width: 1024px) 54vw, 92vw" loupe />
                  </EditorialFrameSwap>
                </EditorialReveal>
              </div>
            )) : pair ? (
              <EditorialReveal curtain className="grid w-28 grid-cols-2 gap-1 sm:w-56 sm:gap-2 lg:w-72">
                {pair.map((frame) => (
                  <FramePreview key={frame.caption} frames={[frame]} aspect="aspect-square" sizes="(min-width: 640px) 140px, 56px"
                    onActivate={() => setActive(index)} active={active === index} activationLabel={`Preview ${category.label.toLowerCase()}: ${frame.caption.toLowerCase()}`} />
                ))}
              </EditorialReveal>
            ) : frames.length > 0 && (
              <EditorialReveal curtain className="w-28 sm:w-56 lg:w-72">
                <FramePreview frames={frames} aspect="aspect-[4/3] sm:aspect-video" sizes="(min-width: 1024px) 288px, (min-width: 640px) 224px, 112px"
                  onActivate={() => setActive(index)} active={active === index} activationLabel={`Preview ${category.label.toLowerCase()}`} />
              </EditorialReveal>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
