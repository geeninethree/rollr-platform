"use client";

import { useScroll, useSpring, useTransform } from "motion/react";
import { FramePreview, type PreviewFrame } from "@/components/portfolio/frame-preview";
import { spring } from "@/lib/motion";

export function HomeHeroMedia({ frames }: { frames: PreviewFrame[] }) {
  const { scrollY } = useScroll();
  const depth = useSpring(scrollY, spring.magnetic);
  const y = useTransform(depth, [0, 720], ["0%", "-5%"]);
  const scale = useTransform(depth, [0, 720], [1.02, 1.16]);

  return (
    <div className="min-w-0 lg:contents">
      <FramePreview frames={frames}
        aspect="aspect-[4/3] lg:aspect-[16/10] lg:max-h-[620px]"
        sizes="(min-width: 1440px) 768px, (min-width: 1024px) calc(58.333vw - 73px), 92vw"
        imageMotion={{ y, scale }} showcase priority />
    </div>
  );
}
