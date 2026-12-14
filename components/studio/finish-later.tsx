"use client";

import { useState } from "react";
import { BusyCalendar } from "@/components/availability/busy-calendar";
import { parseGalleryLink } from "@/lib/links";
import { DEFAULT_SPLIT, splitIsValid } from "@/lib/payment-split";
import { studioNudges, type StudioNudge, type StudioStepId } from "@/lib/studio-steps";
import type { StudioDraft } from "@/lib/studio";

const button = "inline-flex min-h-12 items-center rounded-sm border border-line px-3 text-sm hover:border-primary disabled:opacity-50";
const field = "min-h-12 w-full border-b border-line bg-transparent outline-none focus:border-primary";

export function FinishLater({ draft, onStep, onSave }: {
  draft: StudioDraft;
  onStep: (step: StudioStepId) => void;
  onSave: (patch: Partial<StudioDraft>) => Promise<boolean>;
}) {
  const [dismissed, setDismissed] = useState<StudioNudge["id"][]>([]);
  const [active, setActive] = useState<StudioNudge["id"] | null>(null);
  const [gallery, setGallery] = useState("");
  const [days, setDays] = useState<string[]>([]);
  const [split, setSplit] = useState(DEFAULT_SPLIT);
  const [chapter, setChapter] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const nudges = studioNudges(draft);
  const nudge = nudges.find(({ id }) => !dismissed.includes(id));

  if (!nudge) {
    return nudges.length > 0 ? (
      <button type="button" className={button} onClick={() => setDismissed([])}>Show finish-later ideas</button>
    ) : null;
  }

  const open = active === nudge.id;
  const parsedGallery = parseGalleryLink(gallery);
  const canSave = nudge.id === "gallery" ? Boolean(parsedGallery) :
    nudge.id === "split" ? splitIsValid(split) : nudge.id === "chapter" ? Boolean(chapter.trim() && images.length) : true;

  function openNudge() {
    if (nudge?.step) {
      setDismissed((previous) => [...previous, nudge.id]);
      onStep(nudge.step);
      return;
    }
    setGallery(draft.event_gallery_url ?? "");
    setDays(draft.busy_dates ?? []);
    setSplit(draft.payment_split ?? DEFAULT_SPLIT);
    setChapter("");
    setImages([]);
    setActive(nudge?.id ?? null);
  }

  async function save() {
    if (!nudge || !canSave || saving) return;
    const patch: Partial<StudioDraft> = nudge.id === "gallery" ? { event_gallery_url: parsedGallery ?? "" } :
      nudge.id === "busy" ? { busy_dates: days } :
      nudge.id === "split" ? { payment_split: split } : {
        cv: {
          ...draft.cv,
          chapters: [...(draft.cv?.chapters ?? []), { id: crypto.randomUUID(), title: chapter.trim(), images }],
        },
      };
    setSaving(true);
    try {
      if (await onSave(patch)) {
        setDismissed((previous) => [...previous, nudge.id]);
        setActive(null);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="finish-later-title" className="space-y-3 border border-line p-4 sm:p-5">
      <h2 id="finish-later-title" className="text-lg font-semibold">Finish later</h2>
      <p className="text-sm text-paper-dim">{nudge.message}</p>
      {open && nudge.id === "gallery" && (
        <input aria-label="Event gallery link" placeholder="Paste a gallery link" inputMode="url"
          autoFocus className={field} value={gallery} onChange={(event) => setGallery(event.target.value)} />
      )}
      {open && nudge.id === "busy" && <div className="max-w-md"><BusyCalendar value={days} onChange={setDays} /></div>}
      {open && nudge.id === "split" && (
        <div className="grid max-w-md grid-cols-3 gap-2">
          {split.map((part, index) => (
            <label key={part.label} className="text-sm">
              {part.label} (%)
              <input type="number" inputMode="numeric" min={0} max={100} className={`${field} font-mono`}
                value={part.percent} onChange={(event) => {
                  const percent = Number(event.target.value);
                  setSplit((previous) => previous.map((value, i) => i === index ? { ...value, percent } : value));
                }} />
            </label>
          ))}
          <p className="col-span-3 font-mono text-sm">Total {split.reduce((sum, part) => sum + part.percent, 0)}%</p>
        </div>
      )}
      {open && nudge.id === "chapter" && (
        <div className="space-y-2">
          <input aria-label="Chapter title" placeholder="Name this project" maxLength={80}
            autoFocus value={chapter} onChange={(event) => setChapter(event.target.value)} className={field} />
          <div className="flex flex-wrap gap-2">
            {draft.works.filter((work) => work.media_type === "image").map((work, index) => (
              <button key={work.id} type="button" aria-pressed={images.includes(work.url)}
                className={`${button} ${images.includes(work.url) ? "border-primary text-primary" : ""}`}
                onClick={() => setImages((previous) => previous.includes(work.url)
                  ? previous.filter((url) => url !== work.url) : [...previous, work.url])}>
                {work.title || `Photo ${index + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {open ? <button type="button" disabled={saving || !canSave} className={button} onClick={() => void save()}>
          {saving ? "Saving…" : "Save"}
        </button> : <button type="button" className={button} onClick={openNudge}>{nudge.action}</button>}
        <button type="button" className={button} disabled={saving}
          onClick={() => {
            setActive(null);
            setDismissed((previous) => [...previous, nudge.id]);
          }}>Later</button>
      </div>
    </section>
  );
}
