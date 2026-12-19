"use client";

import Image from "next/image";
import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { parseWorkLink } from "@/lib/links";
import { workLinks, type OnboardingDraft, type OnboardingPhoto } from "@/lib/onboarding";
import { onboardingWorkProgress, type PortfolioRule } from "@/lib/portfolio-rules";
import { uploadCreatorImage } from "@/lib/storage";

type PendingPhoto = { id: string; name: string; preview: string; progress: number };

export function SignupWork({ draft, rule, patch, busy, onBusy }: {
  draft: OnboardingDraft;
  rule: PortfolioRule;
  patch: (update: Partial<OnboardingDraft> | ((previous: OnboardingDraft) => OnboardingDraft)) => void;
  busy: boolean;
  onBusy: (value: boolean) => void;
}) {
  const files = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<PendingPhoto[]>([]);
  const [error, setError] = useState("");
  const editor = rule.kind === "before_after";
  const video = rule.kind === "clip";
  const showLinks = video || (editor && draft.editSample === "reels");
  const links = workLinks(draft.clips);
  const progress = onboardingWorkProgress(rule, draft.photos.length, links.length, Boolean(parseWorkLink(draft.filmLink)));
  const unit = rule.id === "wedding_photo" ? "wedding photos" : video ? "clips" : editor ? (showLinks ? "reels" : "pairs") : "photos";
  const count = editor ? (showLinks ? links.length : Math.floor(draft.photos.length / 2)) : progress.have;
  const cap = editor ? rule.max * 2 : rule.max;

  async function upload(picked: FileList | null) {
    if (!picked || busy) return;
    const batch = Array.from(picked).slice(0, Math.max(0, cap - draft.photos.length));
    if (!batch.length) return;
    setError(picked.length > batch.length ? `You can add up to ${cap} photos here.` : "");
    const pending = batch.map((file) => ({
      id: crypto.randomUUID(), name: file.name, preview: URL.createObjectURL(file), progress: 0,
    }));
    setQueue(pending);
    onBusy(true);
    const fingerprints = new Set(draft.photos.map((photo) => photo.fingerprint));
    try {
      for (let index = 0; index < batch.length; index++) {
        const file = batch[index];
        const item = pending[index];
        const result = await uploadCreatorImage(file, "work", {
          onboarding: true,
          onProgress: (fraction) => setQueue((items) => items.map((photo) =>
            photo.id === item.id ? { ...photo, progress: fraction } : photo
          )),
        });
        if (result.url && result.proof && result.fingerprint) {
          if (fingerprints.has(result.fingerprint)) {
            setError("That photo is already here.");
          } else {
            fingerprints.add(result.fingerprint);
            const photo: OnboardingPhoto = {
              url: result.url, proof: result.proof, fingerprint: result.fingerprint, name: file.name,
            };
            patch((previous) => ({ ...previous, photos: [...previous.photos, photo] }));
          }
        } else {
          setError(result.error || "Couldn’t upload this photo. Try again.");
        }
        setQueue((items) => items.filter(({ id }) => id !== item.id));
      }
    } finally {
      pending.forEach(({ preview }) => URL.revokeObjectURL(preview));
      setQueue([]);
      onBusy(false);
    }
  }

  const linkClass = "block min-h-12 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus:border-primary";

  return (
    <div className="space-y-4">
      <p className="text-sm text-paper-dim">
        {editor ? "Add before and after photos in order, or link your reels." : rule.instruction}
      </p>
      {editor && (
        <div className="flex gap-2">
          {(["pairs", "reels"] as const).map((mode) => (
            <button key={mode} type="button" aria-pressed={draft.editSample === mode} disabled={busy}
              onClick={() => patch({ editSample: mode })}
              className={`min-h-12 rounded-full border px-3 text-sm ${draft.editSample === mode ? "border-primary text-primary" : "border-line"}`}>
              {mode === "pairs" ? "Before and after" : "Reel links"}
            </button>
          ))}
        </div>
      )}
      <p aria-live="polite" className="font-mono text-sm text-primary">{count} of {rule.min} {unit}{count > 0 ? ", nice" : ""}</p>
      {showLinks ? (
        <div className="space-y-3">
          {Array.from({ length: Math.min(rule.max, Math.max(rule.min, draft.clips.length)) }, (_, index) => (
            <input key={index} aria-label={`${editor ? "Reel" : "Clip"} link ${index + 1}`}
              placeholder={`${editor ? "Reel" : "Clip"} link ${index + 1}`} type="text" inputMode="url"
              autoComplete="off" autoCapitalize="none" enterKeyHint="next" autoFocus={video && index === 0}
              className={linkClass} value={draft.clips[index] ?? ""} maxLength={1024}
              onChange={(event) => {
                const clips = Array.from({ length: Math.max(index + 1, draft.clips.length) }, (_, i) => draft.clips[i] ?? "");
                clips[index] = event.target.value;
                patch({ clips });
              }} />
          ))}
          {video && (
            <input aria-label="Full film or reel link" placeholder="Full film or reel link" inputMode="url"
              autoComplete="off" autoCapitalize="none" enterKeyHint="next"
              className={linkClass} value={draft.filmLink} maxLength={1024}
              onChange={(event) => patch({ filmLink: event.target.value })} />
          )}
        </div>
      ) : (
        <>
          <button type="button" disabled={busy || draft.photos.length >= cap} onClick={() => files.current?.click()}
            className="inline-flex min-h-12 items-center gap-2 rounded-sm border border-line px-4 font-semibold disabled:opacity-50">
            <Plus className="h-4 w-4" /> {draft.photos.length ? "Add more photos" : "Choose photos"}
          </button>
          <input ref={files} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
            multiple hidden onChange={(event) => { void upload(event.target.files); event.target.value = ""; }} />
          {(draft.photos.length > 0 || queue.length > 0) && (
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-line bg-card p-2 sm:grid-cols-4">
              {draft.photos.map((photo, index) => (
                <div key={photo.url} className="relative aspect-square overflow-hidden bg-secondary">
                  <Image src={photo.url} alt={photo.name} fill unoptimized sizes="120px" className="object-cover" />
                  {editor && <span className="absolute bottom-0 left-0 bg-ink px-1 font-mono text-xs">{index % 2 === 0 ? "Before" : "After"}</span>}
                  <button type="button" aria-label={`Remove ${photo.name}`}
                    className="absolute right-0 top-0 grid h-12 w-12 place-items-center bg-ink/80"
                    onClick={() => patch((previous) => ({ ...previous, photos: previous.photos.filter(({ url }) => url !== photo.url) }))}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {queue.map((photo) => (
                <div key={photo.id} className="relative isolate flex aspect-square items-center justify-center overflow-hidden bg-secondary">
                  <Image src={photo.preview} alt={photo.name} fill unoptimized sizes="120px" className="-z-10 object-cover opacity-50"
                    onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} />
                  <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90" role="progressbar"
                    aria-label={`Uploading ${photo.name}`} aria-valuenow={Math.round(photo.progress * 100)}>
                    <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" className="text-paper/50" strokeWidth="2" />
                    <circle cx="18" cy="18" r="15" pathLength="100" fill="none" stroke="currentColor" className="text-primary"
                      strokeWidth="2" strokeDasharray={`${photo.progress * 100} 100`} />
                  </svg>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {error && <p role="alert" className="text-sm">{error}</p>}
    </div>
  );
}
