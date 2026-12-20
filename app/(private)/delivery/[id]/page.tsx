"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Copy, Loader2, Printer } from "lucide-react";
import { DeliveryDocument } from "@/components/docs/delivery-document";
import { ShareWhatsAppButton } from "@/components/docs/share-whatsapp-button";
import { Button } from "@/components/ui/button";
import {
  fetchDeliveryNoteById,
  publicDeliveryPath,
  type DeliveryNote,
} from "@/lib/delivery-notes";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function DeliveryDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id || "");
  const [note, setNote] = useState<DeliveryNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Couldn’t connect.");
      setLoading(false);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace(`/login?next=/delivery/${id}`);
      return;
    }
    const result = await fetchDeliveryNoteById(supabase, id, user.id);
    if (result.error || !result.note) {
      setError(result.error || "Not found");
      setLoading(false);
      return;
    }
    setNote(result.note);
    setShareUrl(
      `${window.location.origin}${publicDeliveryPath(result.note.public_token)}`
    );
    setLoading(false);
  }, [id, router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-base text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }
  if (error || !note) {
    return (
      <div className="page-shell py-16 text-center">
        <p className="text-base text-destructive">{error || "Not found"}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/delivery">Back</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="workspace">
      <div className="editorial-shell space-y-5 py-8 print:hidden">
        <div className="grid gap-4 border-b border-line pb-5">
          <div className="min-w-0">
            <p className="editorial-meta font-medium uppercase tracking-wide text-primary">
              Delivery note
            </p>
            <h1 className="editorial-title">{note.note_number}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / PDF
            </Button>
            <Button type="button" variant="outline" onClick={() => void copyLink()}>
              <Copy className="h-4 w-4" /> {copied ? "Copied" : "Copy link"}
            </Button>
            <ShareWhatsAppButton
              clientPhone={note.client_phone}
              clientName={note.client_name}
              creatorName={note.creator_name}
              docKind="delivery note"
              docNumber={note.note_number}
              shareUrl={shareUrl}
              extraLines={
                note.access_note
                  ? [`Access: ${note.access_note}`]
                  : undefined
              }
            />
            <Button asChild variant="ghost">
              <Link href="/delivery">All notes</Link>
            </Button>
          </div>
        </div>
        {shareUrl && (
          <p className="break-all border-y border-line px-3 py-2 font-mono text-base text-paper-dim">
            {shareUrl}
          </p>
        )}
      </div>
      <div className="page-shell pb-16 print:max-w-none print:p-0">
        <DeliveryDocument note={note} />
      </div>
    </div>
  );
}
