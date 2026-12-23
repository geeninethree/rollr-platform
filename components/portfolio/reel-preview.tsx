"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { duration, editorial } from "@/lib/motion";

const reducedMotion = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(reducedMotion);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

export function ReelPreview({ frames, clips, sizes, unoptimized }: {
  frames: string[];
  clips: string[];
  sizes: string;
  unoptimized?: boolean;
}) {
  const reduce = useSyncExternalStore(
    subscribeToMotionPreference,
    () => window.matchMedia(reducedMotion).matches,
    () => false,
  );
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [hover, setHover] = useState(false);
  const [playing, setPlaying] = useState<boolean | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [visibleClip, setVisibleClip] = useState<string>();
  const active = !reduce && (playing ?? hover);
  const clip = clips.find((src) => !failed.includes(src));
  const available = Boolean(clip || frames.length);

  useEffect(() => {
    const media = root.current?.parentElement;
    if (!media || reduce || !available) return;
    function enter(event: PointerEvent) {
      if (event.pointerType === "mouse") {
        setPlaying(null);
        setHover(true);
      }
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === "mouse") reset();
    }
    function reset() {
      setHover(false);
      setPlaying(null);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) reset();
    });
    observer.observe(media);
    media.addEventListener("pointerenter", enter);
    media.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      media.removeEventListener("pointerenter", enter);
      media.removeEventListener("pointerleave", leave);
    };
  }, [available, reduce]);

  useEffect(() => {
    const element = video.current;
    if (!active || !clip || !element) return;
    let cancelled = false;
    element.play().catch(() => {
      if (!cancelled) setFailed((sources) => [...sources, clip]);
    });
    return () => {
      cancelled = true;
      element.pause();
      if (element.currentTime) element.currentTime = 0;
      setVisibleClip(undefined);
    };
  }, [active, clip]);

  if (reduce || !available) return null;

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 z-[3] motion-reduce:hidden">
      {active && (clip ? (
        <video
          key={clip}
          ref={video}
          src={clip}
          muted
          playsInline
          loop
          preload="metadata"
          aria-hidden
          className="absolute inset-0 size-full object-cover"
          style={{ visibility: visibleClip === clip ? "visible" : "hidden" }}
          onPlaying={() => setVisibleClip(clip)}
          onError={() => setFailed((sources) => [...sources, clip])}
          onTimeUpdate={(event) => {
            if (event.currentTarget.currentTime >= editorial.reelLength) event.currentTarget.currentTime = 0;
          }}
        />
      ) : <ImageReel frames={frames} sizes={sizes} unoptimized={unoptimized} />)}
      <button type="button" aria-pressed={active} aria-label="Reel preview"
        className="pointer-events-auto absolute left-2 top-2 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-ink px-3 font-mono text-xs uppercase text-paper hover:text-amber"
        onClick={() => setPlaying(!active)}>
        {active ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
        {active ? "Pause reel" : "Play reel"}
        {!clip && <span className="text-amber">0:{editorial.reelLength}</span>}
      </button>
    </div>
  );
}

function ImageReel({ frames, sizes, unoptimized }: { frames: string[]; sizes: string; unoptimized?: boolean }) {
  const [ready, setReady] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const interval = editorial.reelLength / frames.length;
  const current = frames[step % frames.length];

  useEffect(() => {
    const timer = window.setInterval(() => setStep((previous) => previous + 1), interval * 1000);
    return () => window.clearInterval(timer);
  }, [interval]);

  // Leave the last decoded frame in place while the next one loads.
  const shown = Array.from({ length: frames.length }, (_, offset) =>
    frames[(step - offset + frames.length) % frames.length]).find((src) => ready.includes(src));

  return frames.map((src, index) => (
    <motion.div key={src} aria-hidden className="absolute inset-0"
      initial={false} animate={{ opacity: shown === src ? 1 : 0 }}
      transition={{ duration: duration.base }}>
      <motion.div className="absolute inset-0" initial={false}
        animate={{ scale: current === src ? 1.11 : 1, x: current === src ? (index % 2 ? "2%" : "-2%") : "0%" }}
        transition={{ duration: current === src ? interval + duration.base : 0, ease: "linear" }}>
        <Image src={src} alt="" fill sizes={sizes} loading="eager" unoptimized={unoptimized}
          onLoad={(event) => {
            void event.currentTarget.decode().then(() => {
              setReady((items) => items.includes(src) ? items : [...items, src]);
            }).catch(() => {});
          }} />
      </motion.div>
    </motion.div>
  ));
}
