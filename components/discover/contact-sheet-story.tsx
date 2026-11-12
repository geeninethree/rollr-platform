"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { duration, ease, spring } from "@/lib/motion";
import { frameLabel } from "@/components/creators/creator-card";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    k: "01",
    title: "Pick who you need.",
    body: "Photographers, videographers, editors. Three equal doors, one Mumbai directory.",
    circle: 5,
  },
  {
    k: "02",
    title: "Say it like a sentence.",
    body: "“I need a wedding photographer in Bandra.” The filters do the rest.",
    circle: 2,
  },
  {
    k: "03",
    title: "Send a brief. Get a WhatsApp.",
    body: "They read your brief first. Numbers stay private until they accept. 0% commission, you pay them directly.",
    circle: 9,
  },
] as const;

/** Hand-drawn grease-pencil circle. */
function GreaseCircle({ animate }: { animate: boolean }) {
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
        initial={animate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: duration.slow, ease: ease.out }}
      />
    </svg>
  );
}

/**
 * apple.com-style sticky story: the section pins for ~2.5 screens while
 * the contact sheet straightens, scales, and the red circle jumps to the
 * frame that matches each step. Transform/opacity only.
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
    const s = v < 0.34 ? 0 : v < 0.67 ? 1 : 2;
    setStep((prev) => (prev === s ? prev : s));
  });
  const rotate = useTransform(scrollYProgress, [0, 1], [-5, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, 0.96]);
  const y = useTransform(scrollYProgress, [0, 1], [24, -12]);

  const sheet = frames.slice(0, 12);
  while (sheet.length < 12 && frames.length) {
    sheet.push(frames[sheet.length % frames.length]);
  }
  const cur = STEPS[step];

  return (
    <section
      ref={ref}
      aria-label="How ROLLR works"
      className={cn("relative", reduce ? "" : "h-[260vh]")}
    >
      <div
        className={cn(
          "flex items-center overflow-hidden",
          reduce ? "py-16" : "sticky top-0 h-[100svh]"
        )}
      >
        <div className="page-shell grid w-full items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div className="min-h-[11rem] sm:min-h-[13rem]">
            <div className="mb-4 flex gap-1.5" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.k} className="relative h-[3px] w-10 bg-foreground/15">
                  {i === step && (
                    <motion.span
                      layoutId={reduce ? undefined : "story-step"}
                      transition={spring.snappy}
                      className="absolute inset-0 bg-primary"
                    />
                  )}
                </span>
              ))}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={cur.k}
                initial={reduce ? false : { opacity: 0, y: 12, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduce ? undefined : { opacity: 0, y: -8, filter: "blur(4px)" }}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                <p className="frame-no">STEP {cur.k}</p>
                <h2 className="display-xl mt-2 text-[2.75rem] sm:text-6xl lg:text-7xl">
                  {cur.title}
                </h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-foreground/70">
                  {cur.body}
                </p>
              </motion.div>
            </AnimatePresence>
            {reduce && (
              <ol className="mt-8 space-y-4 border-t border-border pt-6">
                {STEPS.slice(1).map((s) => (
                  <li key={s.k}>
                    <p className="frame-no">STEP {s.k}</p>
                    <p className="mt-1 text-lg font-bold uppercase [font-stretch:75%]">{s.title}</p>
                    <p className="text-sm text-foreground/65">{s.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <motion.div
            style={reduce ? { rotate: -3 } : { rotate, scale, y }}
            className="relative origin-center bg-[#151513] p-2 sm:p-3"
          >
            {/* film edge */}
            <div className="mb-2 flex justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-primary/80">
              <span>ROLLR · MUMBAI</span>
              <span>KODAK 400TX</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {sheet.map((src, i) => {
                const circled = i === cur.circle;
                return (
                  <div key={i} className="relative">
                    <div
                      className={cn(
                        "media-frame relative aspect-[4/5] bg-secondary transition-opacity duration-300",
                        !circled && step === 2 ? "opacity-50" : "opacity-100"
                      )}
                    >
                      <Image
                        src={src}
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 25vw, 15vw"
                        className="object-cover grayscale-[20%]"
                      />
                    </div>
                    <span className="mt-0.5 block font-mono text-[8px] text-primary/80 sm:text-[9px]">
                      {frameLabel(i)}
                    </span>
                    {circled && (
                      <motion.div
                        layoutId={reduce ? undefined : "grease-circle"}
                        transition={spring.sheet}
                        className="pointer-events-none absolute inset-0"
                      >
                        <GreaseCircle animate={!reduce} key={step} />
                      </motion.div>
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
