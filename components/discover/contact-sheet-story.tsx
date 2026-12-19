"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import { EditorialFrameSwap } from "@/components/ui/editorial-frame-swap";
import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { editorial } from "@/lib/motion";

const steps = [
  ["Pick who you need", "Browse work and compare packages from photographers, videographers and editors."],
  ["Send a brief", "Share your date, budget and what you need. Creator numbers stay private."],
  ["They accept and WhatsApp you", "If they can take the job, they’ll message you on WhatsApp. You pay them directly."],
];

export function ContactSheetStory({ frames }: { frames: PreviewFrame[] }) {
  const track = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 33%", "end 33%"] });
  const rotate = useTransform(scrollYProgress, [0, 1], [-1, 1]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (reduce || !frames.length) return;
    const step = Math.min(Math.floor(progress * steps.length), steps.length - 1);
    if (step === activeRef.current) return;
    activeRef.current = step;
    setActive(step);
  });
  const frame = frames[Math.min(active, frames.length - 1)];

  return (
    <section aria-labelledby="story-title" className="editorial-shell editorial-spread">
      <EditorialReveal><h2 id="story-title" className="editorial-title mb-8 text-balance">From portfolio to brief</h2></EditorialReveal>
      <div className={frames.length ? "story-layout" : undefined}>
        <div className={frames.length ? "story-steps relative" : undefined}>
          {frames.length > 0 && (
            <div aria-hidden className="story-rail pointer-events-none absolute inset-y-0 left-0 w-px bg-line">
              <motion.div data-story-progress="" className="h-full origin-top bg-primary" style={{ scaleY: reduce ? 1 : scrollYProgress }} />
            </div>
          )}
          <ol ref={track} className="divide-y divide-line border-y border-line">
            {steps.map(([title, detail], index) => (
              <li key={title} className={frames.length ? "story-step" : "py-5"}>
                <EditorialReveal delay={index * editorial.stagger}>
                  <span className="editorial-meta text-primary">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="mt-2 text-2xl sm:text-3xl">{title}</h3>
                  <p className="mt-2 max-w-[45ch] text-muted-foreground">{detail}</p>
                </EditorialReveal>
              </li>
            ))}
          </ol>
        </div>
        {frame && (
          <div className="story-media min-w-0">
            <motion.div style={reduce ? undefined : { rotate }} className="story-desktop story-sheet bg-noise relative rounded-xl border border-line bg-card p-5">
              <span aria-hidden className="pointer-events-none absolute right-10 top-10 z-[2] h-9 w-14 rotate-[-12deg] rounded-[50%] border-2 border-grease" />
              <EditorialFrameSwap frameKey={frame.src}>
                <FramePreview frames={[frame]} aspect="aspect-[3/2]" sizes="60vw" />
              </EditorialFrameSwap>
            </motion.div>
            <EditorialReveal curtain className="story-simple story-sheet bg-noise rounded-xl border border-line bg-card p-3 sm:p-5">
              <FramePreview frames={frames} aspect="aspect-[3/2]" sizes="90vw" />
            </EditorialReveal>
          </div>
        )}
      </div>
    </section>
  );
}
