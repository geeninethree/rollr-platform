"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { duration, ease } from "@/lib/motion";
import { frameLabel } from "@/components/creators/creator-card";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    k: "01",
    title: "Pick who you need.",
    body: "Browse portfolios from photographers, videographers and editors.",
    circle: 5,
  },
  {
    k: "02",
    title: "Say it like a sentence.",
    body: "Choose the kind of work, the area and your budget.",
    circle: 2,
  },
  {
    k: "03",
    title: "Send a brief. Get a WhatsApp.",
    body: "If they can take the job, they’ll contact you on WhatsApp. You pay them directly.",
    circle: 8,
  },
] as const;

/** Hand-drawn grease-pencil circle. Drawn once, then faded by scroll. */
function GreaseCircle() {
  return (
    <svg
      viewBox="0 0 120 100"
      className="pointer-events-none absolute -inset-[14%] z-[3] h-[128%] w-[128%] overflow-visible"
      aria-hidden
    >
      <motion.path
        d="M62 8 C 98 6, 116 30, 112 54 C 108 82, 76 96, 50 92 C 22 88, 4 70, 8 46 C 12 22, 36 6, 70 10"
        fill="none"
        stroke="hsl(var(--grease))"
        strokeWidth="4"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: duration.slow, ease: ease.out }}
      />
    </svg>
  );
}

/**
 * Sticky story: the section pins while the contact sheet straightens and
 * the copy and grease circle crossfade with scroll, instead of snapping
 * between steps.
 */
export function ContactSheetStory({ frames }: { frames: string[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const s = v < 0.34 ? 0 : v < 0.68 ? 1 : 2;
    setStep((prev) => (prev === s ? prev : s));
  });
  const rotate = useTransform(scrollYProgress, [0, 1], [-4, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [12, -6]);
  const copy0 = useTransform(scrollYProgress, [0, 0.28, 0.4], [1, 1, 0]);
  const copy1 = useTransform(scrollYProgress, [0.28, 0.4, 0.62, 0.74], [0, 1, 1, 0]);
  const copy2 = useTransform(scrollYProgress, [0.62, 0.74, 1], [0, 1, 1]);
  const copies = [copy0, copy1, copy2];
  const dim = useTransform(scrollYProgress, [0.62, 0.74, 1], [1, 0.55, 0.5]);

  const sheet = Array.from({ length: 9 }, (_, index) => frames.length ? frames[index % frames.length] : undefined);

  return (
    <section
      ref={ref}
      aria-label="How ROLLR works"
      className={cn("relative", reduce ? "" : "h-[280vh]")}
    >
      <div
        className={cn(
          "flex items-center overflow-hidden",
          reduce ? "py-16" : "sticky top-0 h-[100svh]"
        )}
      >
        <div className="page-shell grid w-full items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div className="relative min-h-[11rem] sm:min-h-[13rem]">
            <div className="mb-4 flex gap-1.5" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.k} className="relative h-[3px] w-10 overflow-hidden bg-foreground/15">
                  <motion.span
                    className="absolute inset-0 origin-left bg-primary"
                    style={reduce ? { scaleX: i === 0 ? 1 : 0 } : { scaleX: copies[i] }}
                  />
                </span>
              ))}
            </div>
            {reduce ? (
              <div>
                <p className="frame-no">STEP {STEPS[0].k}</p>
                <h2 className="display-xl mt-2 text-[2.75rem] sm:text-6xl lg:text-7xl">
                  {STEPS[0].title}
                </h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-foreground/70">
                  {STEPS[0].body}
                </p>
                <ol className="mt-8 space-y-4 border-t border-border pt-6">
                  {STEPS.slice(1).map((s) => (
                    <li key={s.k}>
                      <p className="frame-no">STEP {s.k}</p>
                      <p className="mt-1 text-lg font-bold uppercase [font-stretch:75%]">{s.title}</p>
                      <p className="text-sm text-foreground/65">{s.body}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <div className="grid">
              {STEPS.map((s, i) => (
                <motion.div
                  key={s.k}
                  style={{ opacity: copies[i] }}
                  aria-hidden={step !== i}
                  className="col-start-1 row-start-1"
                >
                  <p className="frame-no">STEP {s.k}</p>
                  <h2 className="display-xl mt-2 text-[2.75rem] sm:text-6xl lg:text-7xl">
                    {s.title}
                  </h2>
                  <p className="mt-4 max-w-md text-[15px] leading-relaxed text-foreground/70">
                    {s.body}
                  </p>
                </motion.div>
              ))}
              </div>
            )}
          </div>

          <motion.div
            style={reduce ? undefined : { rotate, scale, y }}
            className="relative origin-center bg-card p-2 sm:p-3"
          >
            <div className="mb-2 flex justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-primary/80">
              <span>ROLLR</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {sheet.map((src, i) => {
                const circleStep = STEPS.findIndex((s) => s.circle === i);
                return (
                  <div key={i} className="relative">
                    <motion.div
                      style={reduce || i === STEPS[2].circle ? undefined : { opacity: dim }}
                      className="media-frame relative aspect-[4/5] bg-secondary"
                    >
                      {src && <Image
                        src={src}
                        alt=""
                        fill
                        sizes="(max-width: 1023px) 30vw, 18vw"
                        className="object-cover grayscale-[20%]"
                      />}
                    </motion.div>
                    <span className="mt-0.5 block font-mono text-[8px] text-primary/80 sm:text-[9px]">
                      {frameLabel(i)}
                    </span>
                    {circleStep >= 0 && !reduce && (
                      <motion.div
                        style={{ opacity: copies[circleStep] }}
                        className="pointer-events-none absolute inset-0"
                      >
                        <GreaseCircle />
                      </motion.div>
                    )}
                    {circleStep === 0 && reduce && (
                      <div className="pointer-events-none absolute inset-0">
                        <GreaseCircle />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}