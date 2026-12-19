"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import { EditorialReveal } from "@/components/ui/editorial-reveal";

export function HomeHeroMedia({ lead, inset }: { lead: PreviewFrame; inset?: PreviewFrame }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 680], ["0%", "-9%"]);
  const scale = useTransform(scrollY, [0, 680], [1.14, 1.3]);
  const insetY = useTransform(scrollY, [0, 680], [0, 68]);

  return (
    <div className="relative min-w-0 lg:col-span-5">
      <EditorialReveal mount curtain delay={0.24}>
        <FramePreview
          frames={[lead]}
          aspect="aspect-[3/2] lg:aspect-[4/5]"
          sizes="(min-width: 1024px) 38vw, 92vw"
          imageMotion={{ y, scale }}
          priority
        />
      </EditorialReveal>
      {inset && (
        <motion.div
          data-hero-inset=""
          style={reduce ? undefined : { y: insetY }}
          className="absolute bottom-12 -left-12 hidden w-[32%] lg:block"
        >
          <EditorialReveal mount curtain delay={0.38} className="border-4 border-background bg-background">
            <FramePreview frames={[inset]} aspect="aspect-square" sizes="13vw" />
          </EditorialReveal>
        </motion.div>
      )}
    </div>
  );
}
