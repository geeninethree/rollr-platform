"use client";

import { SampleProfileLabel } from "@/components/creators/sample-profile-label";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import type { PreviewFrame } from "@/components/portfolio/frame-preview";
import { EditorialReveal } from "@/components/ui/editorial-reveal";

export function FreshFilmstrip({ frames }: { frames: (PreviewFrame & { href: string; label: string })[] }) {
  const id = useId();
  const rail = useRef<HTMLUListElement>(null);
  const visible = useInView(rail, { amount: 0.15 });
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [interacting, setInteracting] = useState(false);
  const direction = useRef(1);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const element = rail.current;
    if (!element || reduce || !visible || !playing || interacting ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame: number;
    let previous = 0;
    let position = element.scrollLeft;
    function step(time: number) {
      if (!element) return;
      const max = element.scrollWidth - element.clientWidth;
      if (document.visibilityState === "visible" && max > 0 && !element.matches(":hover, :focus-within")) {
        if (Math.abs(element.scrollLeft - position) > 2) position = element.scrollLeft;
        position += direction.current * Math.min(40, previous ? time - previous : 0) * 0.032;
        if (position >= max || position < 0) {
          direction.current *= -1;
          position = Math.min(max, Math.max(0, position));
        }
        element.scrollLeft = position;
      }
      previous = time;
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [interacting, playing, reduce, visible]);

  function move(direction: number) {
    const image = rail.current?.firstElementChild;
    if (!image) return;
    setPlaying(false);
    rail.current?.scrollBy({ left: direction * (image.getBoundingClientRect().width + 16), behavior: reduce ? "instant" : "smooth" });
  }

  function dragRail(event: PointerEvent<HTMLUListElement>) {
    const element = event.currentTarget;
    const gesture = drag.current;
    if (!gesture || event.pointerType !== "mouse") return;
    const distance = event.clientX - gesture.x;
    if (!gesture.moved && Math.abs(distance) < 6) return;
    if (!gesture.moved) element.setPointerCapture(event.pointerId);
    gesture.moved = true;
    element.scrollLeft = gesture.left - distance;
  }

  function finishDrag() {
    suppressClick.current = Boolean(drag.current?.moved);
    drag.current = null;
    setInteracting(false);
  }

  const button = "grid size-11 place-items-center rounded-md border border-line bg-card text-paper hover:border-amber hover:text-amber";
  return (
    <section className="editorial-shell border-t border-line pb-8 pt-7 lg:pb-10 lg:pt-9" aria-labelledby={id}>
      <EditorialReveal className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="editorial-title" id={id}>New on ROLLR</h2>
        {frames.length > 1 && (
          <div className="flex gap-2">
            <button type="button" aria-label="Previous photos" className={button} onClick={() => move(-1)}><ArrowLeft size={18} /></button>
            {!reduce && <button type="button" aria-label={playing ? "Pause filmstrip" : "Play filmstrip"} className={button}
              onClick={() => setPlaying((value) => !value)}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>}
            <button type="button" aria-label="Next photos" className={button} onClick={() => move(1)}><ArrowRight size={18} /></button>
          </div>
        )}
      </EditorialReveal>
      <ul ref={rail} className="no-scrollbar flex cursor-grab gap-4 overflow-x-auto px-1 py-1 active:cursor-grabbing"
        aria-label="Recent portfolio work"
        onPointerDown={(event) => {
          suppressClick.current = false;
          if (event.button !== 0) return;
          setInteracting(true);
          if (event.pointerType === "mouse") drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
        }}
        onPointerMove={dragRail}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={() => { if (!drag.current?.moved) finishDrag(); }}
        onLostPointerCapture={() => { if (drag.current) finishDrag(); }}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (suppressClick.current && event.detail > 0) event.preventDefault();
          suppressClick.current = false;
        }}>
        {frames.map(({ src, caption, href, label, isSample }) => (
          <li key={src} className="min-w-0 flex-[0_0_86%] select-none sm:flex-[0_0_48%] lg:flex-[0_0_31%]">
            <Link href={href} className="group block rounded-xl">
              <div className="media-frame aspect-[3/2] rounded-xl bg-card">
                <Image src={src} alt={`Portfolio work by ${caption}`} fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 84vw"
                  className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.04]" />
              </div>
              <p className="mt-2 truncate font-semibold group-hover:text-primary">{caption}</p>
              <p className="editorial-meta">{label}</p>
              {isSample && <SampleProfileLabel />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
