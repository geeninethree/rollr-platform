"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import { spring } from "@/lib/motion";

const steps = [
  ["Pick who you need", "Browse work and compare packages from photographers, videographers and editors."],
  ["Send a brief", "Share your date, budget and what you need. Creator numbers stay private."],
  ["They accept and WhatsApp you", "If they can take the job, they’ll message you on WhatsApp. You pay them directly."],
];

export function ContactSheetStory({ frames }: { frames: PreviewFrame[] }) {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start center", "end end"] });
  const progress = useSpring(scrollYProgress, spring.story);
  const y = useTransform(progress, [0, 1], [8, 0]);
  const rotate = useTransform(progress, [0, 1], [-1.5, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.35, 0.85, 1], [0.35, 1, 1, 0.55]);

  return (
    <section ref={section} aria-labelledby="story-title" className="editorial-shell editorial-spread">
      <h2 id="story-title" className="editorial-title mb-8">From portfolio to brief</h2>
      <div className={frames.length ? "story-layout" : undefined}>
        <ol className="divide-y divide-line border-y border-line">
          {steps.map(([title, detail], index) => (
            <li key={title} className={frames.length ? "story-step" : "py-5"}>
              <span className="editorial-meta text-primary">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-2xl sm:text-3xl">{title}</h3>
              <p className="mt-2 max-w-[45ch] text-muted-foreground">{detail}</p>
            </li>
          ))}
        </ol>
        {frames.length > 0 && (
          <div className="story-media">
            <motion.div style={reduce ? undefined : { rotate, y }} className="story-sheet bg-noise relative rounded-xl border border-line bg-card p-3 sm:p-5">
              <motion.div aria-hidden style={reduce ? undefined : { opacity }} className="story-grease pointer-events-none absolute right-7 top-7 z-[2] h-9 w-14 rotate-[-12deg] rounded-[50%] border-2 border-grease sm:right-10 sm:top-10" />
              <FramePreview frames={frames} aspect="aspect-[3/2]" sizes="(min-width: 1024px) 60vw, 90vw" />
              <div aria-hidden className="story-progress mt-3 h-0.5 bg-line">
                <motion.div className="h-full origin-left bg-primary" style={{ scaleX: scrollYProgress }} />
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
}
