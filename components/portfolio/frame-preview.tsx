"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type PreviewFrame = { src: string; caption: string };

export function FramePreview({
  frames,
  aspect,
  sizes,
  priority = false,
  loupe = false,
  href,
  linkLabel,
  showCaption = true,
  imageMotion,
  onActivate,
  active,
  activationLabel,
}: {
  frames: PreviewFrame[];
  aspect: string;
  sizes: string;
  priority?: boolean;
  loupe?: boolean;
  href?: string;
  linkLabel?: string;
  showCaption?: boolean;
  imageMotion?: { y: MotionValue<string>; scale: MotionValue<number> };
  onActivate?: () => void;
  active?: boolean;
  activationLabel?: string;
}) {
  const [current, setCurrent] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const [failed, setFailed] = useState<number[]>([]);
  const [showLoupe, setShowLoupe] = useState(false);
  const request = useRef({ index: 0, version: 0 });
  const bounds = useRef<DOMRect | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduce = useReducedMotion();
  const frame = frames[current];
  const version = request.current.version;
  const layers = pending !== null ? [current, pending] : previous !== null && !reduce ? [previous, current] : [current];
  const next = frames.findIndex((_, index) =>
    index > (pending ?? current) && !failed.includes(index));
  const nextIndex = next >= 0 ? next : frames.findIndex((_, index) =>
    index !== (pending ?? current) && !failed.includes(index));

  function select(index: number) {
    if (index < 0 || index === pending || failed.includes(index)) return;
    request.current = { index, version: request.current.version + 1 };
    if (index === previous) {
      setCurrent(index);
      setPrevious(reduce ? null : current);
      setPending(null);
      return;
    }
    setPrevious(null);
    setPending(index === current ? null : index);
  }

  function unavailable(index: number, requestedVersion: number) {
    if (index !== current && request.current.version !== requestedVersion) return;
    setFailed((previous) => previous.includes(index) ? previous : [...previous, index]);
    setPending((previous) => previous === index ? null : previous);
  }

  return (
    <figure className="min-w-0">
      <div
        className={cn("media-frame group bg-card", aspect, "rounded-xl")}
        onPointerEnter={(event) => {
          if (!loupe || reduce || event.pointerType !== "mouse" || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
          bounds.current = event.currentTarget.getBoundingClientRect();
          x.set(event.clientX - bounds.current.left);
          y.set(event.clientY - bounds.current.top);
          setShowLoupe(true);
        }}
        onPointerMove={(event) => {
          if (!bounds.current) return;
          x.set(event.clientX - bounds.current.left);
          y.set(event.clientY - bounds.current.top);
        }}
        onPointerLeave={() => {
          bounds.current = null;
          setShowLoupe(false);
        }}
      >
        <motion.div
          className="absolute inset-0"
          data-hero-photo={imageMotion ? "" : undefined}
          style={reduce ? undefined : imageMotion}
        >
        {layers.map((index) => {
          const image = frames[index];
          if (!image || failed.includes(index)) return null;
          const visible = index === current;
          return (
            <Image
              key={image.src}
              src={image.src}
              alt={visible && showCaption ? image.caption : ""}
              aria-hidden={!visible || undefined}
              fill
              sizes={sizes}
              priority={priority && index === 0}
              loading={!visible ? "eager" : undefined}
              className={cn("object-cover", index === pending && "opacity-0", visible && previous !== null && "preview-frame-enter")}
              onAnimationEnd={() => {
                if (visible) setPrevious(null);
              }}
              onLoad={async (event) => {
                if (index !== pending) return;
                try {
                  await event.currentTarget.decode();
                  if (request.current.index !== index || request.current.version !== version) return;
                  setCurrent(index);
                  setPrevious(reduce ? null : current);
                  setPending(null);
                } catch {
                  unavailable(index, version);
                }
              }}
              onError={() => unavailable(index, version)}
            />
          );
        })}
        {(!frame || failed.includes(current)) && (
          <span className="absolute inset-0 grid place-content-center px-3 text-center editorial-meta">Portfolio preview unavailable</span>
        )}
        </motion.div>
        {loupe && showLoupe && !reduce && frame && !failed.includes(current) && (
          <motion.span aria-hidden className="preview-loupe pointer-events-none absolute left-0 top-0 size-10" style={{ x, y }}>
            <span className="block size-full -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary ring-1 ring-ink" />
          </motion.span>
        )}
        {href && <Link href={href} aria-label={linkLabel} className="absolute inset-0 z-[1] rounded-xl focus-visible:ring-inset" />}
        {onActivate && (
          <button
            type="button"
            aria-label={activationLabel}
            aria-pressed={active}
            onFocus={onActivate}
            onClick={onActivate}
            className="absolute inset-0 z-[1] rounded-xl focus-visible:ring-inset"
          />
        )}
      </div>
      {(showCaption || frames.length > 1) && (
        <figcaption className="mt-3 space-y-1">
          {showCaption && frame && <p className="editorial-meta" aria-live="polite">{frame.caption}</p>}
          {frames.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line">
              <button
                type="button"
                onClick={() => select(nextIndex)}
                disabled={nextIndex < 0}
                className="inline-flex min-h-11 items-center gap-2 text-left text-sm font-semibold hover:text-primary disabled:opacity-50"
              >
                Preview work <ArrowRight size={14} aria-hidden />
              </button>
              <div className="flex flex-wrap" role="group" aria-label="Portfolio frames">
                {frames.map(({ src }, index) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => select(index)}
                    disabled={failed.includes(index)}
                    aria-label={`Frame ${index + 1} of ${frames.length}`}
                    aria-pressed={index === current}
                    className="min-h-11 min-w-11 rounded-full font-mono text-xs text-muted-foreground hover:text-foreground aria-pressed:text-primary disabled:opacity-50"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </button>
                ))}
              </div>
              <span role="status" className="sr-only">
                {pending !== null ? `Loading frame ${pending + 1}` : `Frame ${current + 1} of ${frames.length}`}
              </span>
            </div>
          )}
        </figcaption>
      )}
    </figure>
  );
}
