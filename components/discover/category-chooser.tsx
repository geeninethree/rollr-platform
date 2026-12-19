import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import type { CategoryDef } from "@/lib/categories";

export function CategoryChooser({ entries }: { entries: { category: CategoryDef; frames: PreviewFrame[]; pair?: PreviewFrame[] }[] }) {
  return (
    <section className="editorial-shell editorial-spread border-t border-line">
      <h2 className="editorial-title mb-8">Browse by craft</h2>
      <div className="divide-y divide-line border-y border-line">
        {entries.map(({ category, frames, pair }, index) => (
          <article key={category.slug} className={index === 0 ? "grid gap-6 py-6 lg:grid-cols-12 lg:items-center" : "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-5 sm:gap-6"}>
            <div className={index === 0 ? "min-w-0 [container-type:inline-size] lg:col-span-5" : "min-w-0 [container-type:inline-size]"}>
              <h3 className={index === 0 ? "craft-title craft-title-lead" : "craft-title"}>
                <Link href={category.href} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap hover:text-primary">
                  {category.label} <ArrowUpRight className="size-[0.55em] shrink-0" aria-hidden />
                </Link>
              </h3>
              <p className="mt-1 max-w-sm text-muted-foreground">{category.blurb}</p>
            </div>
            {pair ? (
              <div className="grid w-28 grid-cols-2 gap-1 sm:w-56 sm:gap-2 lg:w-72">
                {pair.map((frame) => (
                  <FramePreview key={frame.caption} frames={[frame]} aspect="aspect-square" sizes="(min-width: 640px) 140px, 56px" />
                ))}
              </div>
            ) : frames.length > 0 && (
              <div className={index === 0 ? "min-w-0 lg:col-span-7" : "w-28 sm:w-56 lg:w-72"}>
                <FramePreview frames={index === 0 && frames.length > 1 ? [...frames.slice(1), frames[0]] : frames} aspect={index === 0 ? "aspect-[3/2]" : "aspect-[4/3] sm:aspect-video"} sizes={index === 0 ? "(min-width: 1440px) 775px, (min-width: 1024px) 54vw, 92vw" : "(min-width: 1024px) 288px, (min-width: 640px) 224px, 112px"} loupe={index === 0} />
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
