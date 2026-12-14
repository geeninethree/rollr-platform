"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, Image as ImageIcon, MessageCircle, QrCode } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

/**
 * "Share my page": copy link, WhatsApp, QR code PNG, Instagram story image.
 * Everything is generated from the public URL; nothing private is included.
 */
export function ShareSheet({
  open,
  onClose,
  url,
  handle,
  name,
  line,
  downloadsOnly = false,
}: {
  open: boolean;
  onClose: () => void;
  url: string;
  handle: string;
  name: string;
  line: string;
  downloadsOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void import("qrcode").then(({ default: QRCode }) => QRCode.toDataURL(url, {
      width: 1024,
      margin: 2,
      color: { dark: "#0b0b0a", light: "#efebe3" },
    })).then((data) => { if (active) setQr(data); }).catch(() => { if (active) setQr(null); });
    return () => { active = false; };
  }, [open, url]);

  const wa = `https://wa.me/?text=${encodeURIComponent(`${name} — ${line}\n${url}`)}`;
  const story = `/c/${handle}/story`;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      labelledBy="share-title"
      header={
        <div className="border-b border-border px-5 pb-4 pt-3 sm:px-6 sm:pt-6">
          {!downloadsOnly && <p className="text-overline text-primary">Share</p>}
          <h2 id="share-title" className="mt-1 text-2xl">{downloadsOnly ? "QR & story image" : "Share this page"}</h2>
          <p className="mt-1 truncate font-mono text-xs text-foreground/60">{url.replace(/^https?:\/\//, "")}</p>
        </div>
      }
    >
      <div className="space-y-3 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        {!downloadsOnly && <>
        <Button
          className="h-12 w-full justify-start"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check /> : <Copy />} {copied ? "Link copied" : "Copy link"}
        </Button>
        <Button asChild variant="outline" className="h-12 w-full justify-start">
          <a href={wa} target="_blank" rel="noreferrer">
            <MessageCircle /> Send on WhatsApp
          </a>
        </Button>
        </>}
        <div className="grid grid-cols-2 gap-3">
          <Button asChild={Boolean(qr)} variant="outline" className="h-12 justify-start" disabled={!qr}>
            {qr ? <a href={qr} download={`rollr-${handle}-qr.png`}>
              <QrCode /> QR code
            </a> : <span><QrCode /> QR code</span>}
          </Button>
          <Button asChild variant="outline" className="h-12 justify-start">
            <a href={story} download={`rollr-${handle}-story.png`}>
              <ImageIcon /> Story image
            </a>
          </Button>
        </div>
        {qr && (
          <div className="flex items-center gap-4 border border-border p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code for this page" className="h-24 w-24" />
            <p className="text-sm text-foreground/70">
              Print it on your visiting card or show it at events. <Download className="inline h-3.5 w-3.5" />
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}
