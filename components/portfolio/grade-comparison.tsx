"use client";

import Image from "next/image";
import { ChevronsLeftRight } from "lucide-react";
import { useState, type PointerEvent } from "react";

export function GradeComparison({ src, sizes, unoptimized }: {
  src: string;
  sizes: string;
  unoptimized?: boolean;
}) {
  const [value, setValue] = useState(50);

  function drag(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!bounds?.width) return;
    const percent = Math.round((event.clientX - bounds.left) / bounds.width * 100);
    setValue(Math.max(0, Math.min(100, percent)));
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-[3]">
      <div aria-hidden className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}>
        <Image src={src} alt="" fill sizes={sizes} unoptimized={unoptimized}
          style={{ filter: "contrast(0.72) saturate(0.55) brightness(1.13)" }} />
      </div>
      <div aria-hidden className="absolute inset-x-2 top-2 flex justify-between gap-2 font-mono text-xs">
        <span className="rounded-full bg-ink px-2.5 py-1.5 text-paper">RAW</span>
        <span className="rounded-full bg-ink px-2.5 py-1.5 text-amber">GRADED</span>
      </div>
      <div aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-amber"
        style={{ left: `${value}%` }} />
      <div role="slider" tabIndex={0} aria-label="Compare raw and graded image"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${value}% raw`}
        className="pointer-events-auto absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none cursor-ew-resize select-none place-items-center rounded-full bg-amber text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        style={{ left: `clamp(22px, ${value}%, calc(100% - 22px))` }}
        onClick={(event) => { event.preventDefault(); event.stopPropagation(); }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          event.preventDefault();
          event.stopPropagation();
          drag(event);
        }}
        onKeyDown={(event) => {
          const direction = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
          if (event.key !== "Home" && event.key !== "End" && direction === undefined) return;
          event.preventDefault();
          event.stopPropagation();
          setValue((current) => {
            if (event.key === "Home") return 0;
            if (event.key === "End") return 100;
            return Math.min(100, Math.max(0, current + (direction ?? 0)));
          });
        }}>
        <ChevronsLeftRight size={20} aria-hidden />
      </div>
    </div>
  );
}
