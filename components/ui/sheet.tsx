"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

function useIsMobile(query = "(max-width: 639px)") {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return mobile;
}

/**
 * Sheet / dialog surface.
 * - Mobile (<640px): bottom sheet, slides up on a spring, drag the grabber or
 *   header down to dismiss (rubber-bands when dragged up).
 * - Desktop: centred dialog, fade + scale 0.98 → 1.
 * Only transform/opacity animate. Reduced motion → instant.
 */
export function Sheet({
  open,
  onClose,
  dismissable = true,
  labelledBy,
  className,
  header,
  children,
}: {
  open: boolean;
  onClose: () => void;
  dismissable?: boolean;
  labelledBy?: string;
  className?: string;
  header?: ReactNode;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const mobile = useIsMobile();
  const reduce = useReducedMotion();
  const controls = useDragControls();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissable) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, dismissable, onClose]);

  if (!mounted) return null;

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (!dismissable) return;
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : mobile
      ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
      : {
          initial: { opacity: 0, scale: 0.98, y: 8 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: { opacity: 0, scale: 0.98, y: 8 },
        };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[200] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
        >
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/75"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
            onClick={() => dismissable && onClose()}
          />
          <motion.div
            {...panelMotion}
            transition={reduce ? { duration: 0 } : spring.sheet}
            drag={mobile && !reduce ? "y" : false}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.9 }}
            onDragEnd={onDragEnd}
            className={cn(
              "relative z-10 flex max-h-[min(92vh,100dvh)] w-full max-w-lg flex-col overflow-hidden rounded-t-[4px] border border-border bg-card will-change-transform sm:rounded-sm",
              className
            )}
          >
            <div
              className="shrink-0 cursor-grab touch-none active:cursor-grabbing sm:cursor-auto sm:touch-auto"
              onPointerDown={(e) => mobile && controls.start(e)}
            >
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-foreground/25 sm:hidden" aria-hidden />
              {header}
            </div>
            {children}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
