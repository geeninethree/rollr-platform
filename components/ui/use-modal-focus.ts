"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, iframe, [tabindex]';

export function useModalFocus(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    const panel = ref.current;
    if (!open || !panel) return;

    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Keep keyboard, touch and assistive navigation inside the modal.
    const background: HTMLElement[] = [];
    for (let node: HTMLElement | null = panel; node?.parentElement && node !== document.body; node = node.parentElement) {
      for (const sibling of Array.from(node.parentElement.children)) {
        if (sibling === node || !(sibling instanceof HTMLElement) || sibling.inert) continue;
        if (node === panel && sibling.hasAttribute("data-modal-backdrop")) continue;
        sibling.inert = true;
        background.push(sibling);
      }
    }
    panel.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== "Tab") return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((item) => item.tabIndex >= 0 && !item.matches(":disabled") && item.getClientRects().length > 0);
      const first = items[0];
      const last = items[items.length - 1];
      const focused = document.activeElement;
      if (!first) {
        event.preventDefault();
        panel.focus();
      } else if (event.shiftKey && (focused === first || focused === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener("keydown", onKey);

    return () => {
      panel.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      for (const sibling of background) sibling.inert = false;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open, ref]);
}
