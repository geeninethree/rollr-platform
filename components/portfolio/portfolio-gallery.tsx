"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PortfolioLightbox } from "@/components/portfolio/portfolio-lightbox";
import { worksForMode } from "@/lib/portfolio";
import type { PortfolioItem, ServiceMode } from "@/lib/types";
import { cn } from "@/lib/utils";

type PortfolioGalleryProps = {
  works: PortfolioItem[];
  mode: ServiceMode;
  creatorName: string;
};

type Filter = "all" | "featured" | "shoot" | "edit";

export function PortfolioGallery({
  works,
  mode,
  creatorName,
}: PortfolioGalleryProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  const modeWorks = useMemo(() => worksForMode(works, mode), [works, mode]);

  const filtered = useMemo(() => {
    let list = modeWorks;
    if (filter === "featured") list = list.filter((w) => w.is_featured);
    if (filter === "shoot")
      list = list.filter((w) => w.role === "shoot" || w.role === "both");
    if (filter === "edit")
      list = list.filter((w) => w.role === "edit" || w.role === "both");
    return list;
  }, [modeWorks, filter]);

  if (modeWorks.length === 0) {
    return (
      <section className="space-y-3">
        <h2 className="editorial-title">Portfolio</h2>
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No portfolio pieces for this tab yet.
        </div>
      </section>
    );
  }

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "featured", label: "Featured" },
  ];

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="editorial-title">Portfolio</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {modeWorks.length} pieces · tap to enlarge
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={cn(
                "min-h-11 rounded-full border px-3 text-xs font-medium transition-colors",
                filter === f.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6 sm:gap-4">
        {filtered.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setIndex(modeWorks.findIndex((w) => w.id === item.id));
              setOpen(true);
            }}
            className={cn("media-frame min-w-0 rounded-xl bg-card text-left", i === 0 ? "col-span-full aspect-[3/2]" : "aspect-[4/5] sm:col-span-2")}
          >
            <Image
              src={item.url}
              alt={item.title || `${creatorName} work ${i + 1}`}
              fill
              sizes={i === 0 ? "(min-width: 1024px) 65vw, 92vw" : "(min-width: 640px) 31vw, 45vw"}
              className="object-cover"
              unoptimized={item.url.includes("supabase.co")}
            />
            <div className="absolute inset-x-0 bottom-0 bg-ink p-2.5 sm:p-3">
              <div className="flex flex-wrap gap-1">
                {item.is_featured && (
                  <Badge className="h-5 bg-primary/90 px-1.5 text-[9px] text-primary-foreground hover:bg-primary/90">
                    Featured
                  </Badge>
                )}
                {item.media_type === "video" && (
                  <Badge
                    variant="secondary"
                    className="h-5 gap-0.5 bg-black/50 px-1.5 text-[9px] text-white"
                  >
                    <Play className="h-2.5 w-2.5" /> Video
                  </Badge>
                )}
              </div>
              {item.title && (
                <p className="mt-1 truncate text-[11px] font-medium text-white sm:text-[12px]">
                  {item.title}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>

      <PortfolioLightbox
        items={modeWorks}
        index={Math.max(0, index)}
        open={open}
        onClose={() => setOpen(false)}
        onIndexChange={setIndex}
        creatorName={creatorName}
      />
    </section>
  );
}
