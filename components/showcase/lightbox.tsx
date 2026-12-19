"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { spring } from "@/lib/motion";
import { useModalFocus } from "@/components/ui/use-modal-focus";

export type LightboxState = { group: string; images: string[]; index: number } | null;

/**
 * Full-screen viewer. The opened photo shares a layoutId with its
 * thumbnail, so it zooms out of the gallery. Swipe left/right to move,
 * drag down to dismiss, arrow keys + Esc on desktop.
 */
export function Lightbox({
  state,
  onClose,
  onIndex,
}: {
  state: LightboxState;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useModalFocus(panel, mounted && Boolean(state), onClose);

  const go = useCallback(
    (d: number) => {
      if (!state) return;
      onIndex((state.index + d + state.images.length) % state.images.length);
    },
    [state, onIndex]
  );

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, go]);

  if (!mounted) return null;

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.y) > 120 && Math.abs(info.offset.y) > Math.abs(info.offset.x)) return onClose();
    if (info.offset.x < -80 || info.velocity.x < -500) go(1);
    else if (info.offset.x > 80 || info.velocity.x > 500) go(-1);
  };

  return createPortal(
    <AnimatePresence>
      {state && (
        <motion.div
          key="lb"
          ref={panel}
          tabIndex={-1}
          className="fixed inset-0 z-[300] flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-ink"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0 } : undefined}
            onClick={onClose}
          />
          <motion.div
            layoutId={reduce ? undefined : `${state.group}-${state.index}`}
            transition={spring.sheet}
            drag={reduce ? false : true}
            dragSnapToOrigin
            dragElastic={0.5}
            onDragEnd={onDragEnd}
            className="relative h-[82svh] w-[94vw] max-w-6xl touch-none motion-safe:cursor-grab motion-safe:active:cursor-grabbing"
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div
                key={state.images[state.index]}
                initial={reduce ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0"
              >
                <Image
                  src={state.images[state.index]}
                  alt=""
                  fill
                  sizes="94vw"
                  className="select-none object-contain"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-6 flex items-center justify-center gap-4 font-mono text-[11px] uppercase tracking-widest text-paper/70">
            {String(state.index + 1).padStart(2, "0")} / {String(state.images.length).padStart(2, "0")}
            <span className="hidden sm:inline">· swipe or ← →</span>
          </div>
          <button onClick={onClose} aria-label="Close viewer" className="absolute right-4 top-4 p-3 text-paper/80 hover:text-paper">
            <X className="h-6 w-6" />
          </button>
          {state.images.length > 1 && <>
            <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute bottom-2 left-2 flex h-11 w-11 items-center justify-center text-paper/80 hover:text-paper sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button onClick={() => go(1)} aria-label="Next photo" className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center text-paper/80 hover:text-paper sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2">
              <ChevronRight className="h-6 w-6" />
            </button>
          </>}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
