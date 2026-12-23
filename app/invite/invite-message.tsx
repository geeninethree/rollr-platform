"use client";

import { useRef, useState } from "react";

export function InviteMessage({ message }: { message: string }) {
  const preview = useRef<HTMLParagraphElement>(null);
  const [status, setStatus] = useState("");

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setStatus("Message copied.");
    } catch {
      const selection = window.getSelection();
      if (preview.current && selection) {
        const range = document.createRange();
        range.selectNodeContents(preview.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setStatus("Select and copy the message above.");
    }
  }

  return (
    <div className="rounded-xl border border-line bg-card p-5 sm:p-8">
      <h2 className="editorial-meta text-primary">Message preview</h2>
      <p ref={preview} className="mt-4 whitespace-pre-wrap break-words">{message}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"
          className="editorial-action bg-whatsapp text-ink hover:bg-whatsapp/90">
          Send on WhatsApp
        </a>
        <button type="button" onClick={() => void copyMessage()}
          className="editorial-action border border-line hover:border-paper">
          Copy message
        </button>
      </div>
      <p role="status" className="mt-3 min-h-5 text-sm text-muted-foreground">{status}</p>
    </div>
  );
}
