"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import type { PortfolioItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useModalFocus } from "@/components/ui/use-modal-focus";

type PortfolioLightboxProps = {
  items: PortfolioItem[];
  index: number;
  open: boolean;
  onClose: () => void;
  onIndexChange: (i: number) => void;
  creatorName: string;
};

export function PortfolioLightbox({
  items,
  index,
  open,
  onClose,
  onIndexChange,
  creatorName,
}: PortfolioLightboxProps) {
  const item = items[index];
  const panel = useRef<HTMLDivElement>(null);
  useModalFocus(panel, open && Boolean(item), onClose);

  useEffect(() => {
    if (!open || !item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onIndexChange((index + 1) % items.length);
      if (e.key === "ArrowLeft")
        onIndexChange((index - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, item, index, items.length, onIndexChange]);

  if (!open || !item) return null;

  return (
    <div
      ref={panel}
      tabIndex={-1}
      className="fixed inset-0 z-[200] flex flex-col bg-ink"
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio viewer"
    >
      <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] text-sm text-paper-dim sm:px-4 sm:py-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-paper">
            {item.title || `${creatorName} · work`}
          </p>
          <p className="text-sm text-paper-dim">
            {index + 1} / {items.length}
            {item.category ? ` · ${item.category}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {item.video_url && (
            <a
              href={item.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md px-2 text-sm text-paper-dim hover:bg-white/10 hover:text-paper"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open video</span>
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-md text-paper-dim hover:bg-white/10 hover:text-paper"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-12 sm:pb-6">
        {items.length > 1 && (
          <button
            type="button"
            className="absolute left-1 z-10 flex h-11 w-11 items-center justify-center rounded-md bg-white/10 text-paper hover:bg-white/20 sm:left-4"
            aria-label="Previous"
            onClick={() =>
              onIndexChange((index - 1 + items.length) % items.length)
            }
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          className={cn(
            "relative flex h-full w-full max-w-5xl items-center justify-center px-8 sm:px-0"
          )}
        >
          <div className="relative h-[min(70vh,100%)] w-full max-w-4xl">
            <Image
              src={item.url}
              alt={item.title || `Work by ${creatorName}`}
              fill
              className="object-contain"
              sizes="100vw"
              priority
              unoptimized={item.url.includes("supabase.co")}
            />
          </div>
        </div>

        {items.length > 1 && (
          <button
            type="button"
            className="absolute right-1 z-10 flex h-11 w-11 items-center justify-center rounded-md bg-white/10 text-paper hover:bg-white/20 sm:right-4"
            aria-label="Next"
            onClick={() => onIndexChange((index + 1) % items.length)}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {item.caption && (
        <p className="px-4 pb-4 text-center text-sm text-paper-dim">
          {item.caption}
        </p>
      )}
    </div>
  );
}
