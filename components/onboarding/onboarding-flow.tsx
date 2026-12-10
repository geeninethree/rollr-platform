"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Camera, Check, Clapperboard, Lock, Plus, Scissors, X } from "lucide-react";
import { BusyCalendar } from "@/components/availability/busy-calendar";
import { LOCATIONS } from "@/lib/mock-data";
import { EMPTY_DRAFT, loadDraft, saveDraft, type OnboardingDraft } from "@/lib/onboarding";
import { PLAN_COPY } from "@/lib/plans";
import { ruleById, ruleProgress, rulesForRole } from "@/lib/portfolio-rules";
import { parseGalleryLink, parseInstagram, parseWebsite } from "@/lib/links";
import { getPriceGuide } from "@/lib/pricing";
import { normaliseWhatsApp } from "@/lib/format";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

type StepId =
  | "role" | "specialty" | "name" | "area" | "work" | "gallery" | "presence"
  | "price" | "whatsapp" | "busy" | "cv" | "done";

type Step = { id: StepId; optional?: boolean };

const STEPS: Step[] = [
  { id: "role" },
  { id: "specialty" },
  { id: "name" },
  { id: "area" },
  { id: "work" },
  { id: "gallery" },
  { id: "presence" },
  { id: "price" },
  { id: "whatsapp" },
  { id: "busy", optional: true },
  { id: "cv", optional: true },
  { id: "done" },
];

const ROLES = [
  { id: "photographer", label: "I take photos", icon: Camera },
  { id: "videographer", label: "I shoot video", icon: Clapperboard },
  { id: "editor", label: "I edit", icon: Scissors },
] as const;

const DEMO_SEED: Partial<OnboardingDraft> = {
  role: "photographer",
  ruleId: "wedding_photo",
  name: "Aarav Mehta",
  areas: ["Bandra / Khar", "Juhu"],
  uploads: [
    "photo-1519741497674-611481863552", "photo-1606800052052-a08af7148866", "photo-1465495976277-4387d4b0b4c6",
    "photo-1520854221256-17451cc331bf", "photo-1511285560929-80b456fea0bc", "photo-1529636798458-92182e662485",
    "photo-1583939003579-730e3918a45a",
  ].map((id, i) => ({ id: `d${i}`, name: `IMG_${2040 + i}.HEIC`, url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=400&q=70` })),
};

function Big({ children }: { children: React.ReactNode }) {
  return <h1 className="display-xl text-[2.9rem] leading-[0.9] sm:text-7xl">{children}</h1>;
}
function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 max-w-md text-[15px] leading-relaxed text-foreground/65">{children}</p>;
}
function BigInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "mt-8 h-16 w-full border-b-2 border-foreground/25 bg-transparent text-2xl font-semibold outline-none transition-colors placeholder:text-foreground/25 focus:border-primary sm:text-3xl",
        props.className
      )}
    />
  );
}

export function OnboardingFlow({ initialStep, demo }: { initialStep?: number; demo?: boolean }) {
  const reduce = useReducedMotion();
  const [d, setD] = useState<OnboardingDraft>(EMPTY_DRAFT);
  const [ready, setReady] = useState(false);
  const [dir, setDir] = useState(1);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loaded = loadDraft();
    const seeded = demo ? { ...loaded, ...DEMO_SEED } : loaded;
    setD({ ...seeded, step: initialStep ?? seeded.step ?? 0 });
    setReady(true);
  }, [initialStep, demo]);

  // Autosave on every change (debounced), with a quiet "Saved" tick.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      saveDraft(d);
      setSaved(true);
      setTimeout(() => setSaved(false), 1200);
    }, 300);
    return () => clearTimeout(t);
  }, [d, ready]);

  const up = useCallback((patch: Partial<OnboardingDraft>) => setD((p) => ({ ...p, ...patch })), []);
  const step = STEPS[Math.min(d.step, STEPS.length - 1)];
  const rule = ruleById(d.ruleId);
  const progress = ruleProgress(rule ?? { min: 0, linkMin: undefined } as never, d.uploads.length, d.filmLink && parseWebsite(d.filmLink) ? 1 : 0);
  const ig = parseInstagram(d.instagram);
  const site = parseWebsite(d.website);
  const wa = normaliseWhatsApp(d.whatsapp || "");

  const canNext = useMemo(() => {
    switch (step.id) {
      case "role": return Boolean(d.role);
      case "specialty": return Boolean(rule);
      case "name": return (d.name?.trim().length ?? 0) >= 2;
      case "area": return d.areas.length > 0;
      case "work": return progress.done;
      case "gallery": return Boolean(parseGalleryLink(d.galleryLink));
      case "presence": return Boolean(ig || site);
      case "price": return (d.price ?? 0) >= 500;
      case "whatsapp": return wa.length >= 12;
      default: return true;
    }
  }, [step.id, d, rule, progress.done, ig, site, wa]);

  const go = (delta: number) => {
    setDir(delta);
    up({ step: Math.max(0, Math.min(STEPS.length - 1, d.step + delta)) });
  };

  const onFiles = (files: FileList | null) => {
    if (!files || !rule) return;
    // Show an instant local preview, then send each photo through the server pipeline
    // (/api/upload: auto-rotate, strip GPS, watermark, WebP; original kept private).
    // Signed-out visitors (401) just keep the preview, so the demo flow still works.
    const room = rule.max - d.uploads.length;
    const picked = Array.from(files).slice(0, Math.max(0, room));
    const add = picked.map((f, i) => ({
      id: `${Date.now()}-${i}`,
      name: f.name,
      url: URL.createObjectURL(f),
    }));
    up({ uploads: [...d.uploads, ...add] });
    picked.forEach((f, i) => {
      if (!/^image\//.test(f.type) && !/\.(heic|heif)$/i.test(f.name)) return;
      const form = new FormData();
      form.append("file", f);
      form.append("kind", "work");
      fetch("/api/upload", { method: "POST", body: form })
        .then((r) => r.json().catch(() => null))
        .then((j: { ok?: boolean; url?: string } | null) => {
          if (j?.ok && j.url) {
            const url = j.url;
            setD((p) => ({ ...p, uploads: p.uploads.map((u) => (u.id === add[i].id ? { ...u, url } : u)) }));
          }
        })
        .catch(() => {});
    });
  };

  if (!ready) return <div className="min-h-[100svh]" />;

  const guide = getPriceGuide(rule?.categories[0] ?? "Wedding", d.role === "editor" ? "edit" : "shoot");
  const pct = ((d.step + (canNext ? 0.5 : 0)) / (STEPS.length - 1)) * 100;

  return (
    <div className="flex min-h-[100svh] flex-col">
      {/* Progress: a thin bar only */}
      <div className="fixed inset-x-0 top-0 z-50 h-[3px] bg-foreground/10">
        <motion.div className="h-full origin-left bg-primary" animate={{ scaleX: Math.min(1, pct / 100) }} transition={spring.sheet} style={{ width: "100%" }} />
      </div>

      <div className="flex items-center justify-between px-4 pt-5 sm:px-8">
        {d.step > 0 && step.id !== "done" ? (
          <button type="button" onClick={() => go(-1)} className="-ml-2 inline-flex h-11 w-11 items-center justify-center text-foreground/60 active:scale-[0.94]" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/50">ROLLR</Link>
        )}
        <span className={cn("font-mono text-[10px] uppercase tracking-wider text-foreground/40 transition-opacity duration-300", saved ? "opacity-100" : "opacity-0")} aria-live="polite">
          Saved
        </span>
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-36 pt-8 sm:px-8 sm:pt-16">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.section
            key={step.id}
            custom={dir}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 * dir, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40 * dir, filter: "blur(6px)" }}
            transition={reduce ? { duration: 0.15 } : spring.sheet}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canNext && (e.target as HTMLElement).tagName === "INPUT") go(1);
            }}
          >
            {step.id === "role" && (
              <>
                <Big>What do you do?</Big>
                <Hint>Pick the one clients should find you for. You can add more later.</Hint>
                <div className="mt-8 grid gap-3">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => { up({ role: r.id, ruleId: undefined, uploads: [] }); setDir(1); setTimeout(() => setD((p) => ({ ...p, step: 1 })), 180); }}
                      className={cn(
                        "relative flex h-20 items-center gap-4 border px-5 text-left text-xl font-bold uppercase transition-colors [font-stretch:75%] active:scale-[0.98]",
                        d.role === r.id ? "border-primary text-primary-foreground" : "border-border hover:border-foreground/50"
                      )}
                    >
                      {d.role === r.id && <motion.span layoutId="role-pick" transition={spring.snappy} className="absolute inset-0 bg-primary" />}
                      <r.icon className="relative h-6 w-6" />
                      <span className="relative">{r.label}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step.id === "specialty" && d.role && (
              <>
                <Big>What do you shoot most?</Big>
                <Hint>This sets what clients see first, and what we ask you to upload.</Hint>
                <div className="mt-8 grid gap-2">
                  {rulesForRole(d.role).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => { up({ ruleId: r.id }); setDir(1); setTimeout(() => setD((p) => ({ ...p, step: 2 })), 180); }}
                      className={cn(
                        "relative flex min-h-16 items-center justify-between gap-3 border px-5 py-3 text-left transition-colors active:scale-[0.98]",
                        d.ruleId === r.id ? "border-primary text-primary-foreground" : "border-border hover:border-foreground/50"
                      )}
                    >
                      {d.ruleId === r.id && <motion.span layoutId="rule-pick" transition={spring.snappy} className="absolute inset-0 bg-primary" />}
                      <span className="relative text-lg font-bold uppercase [font-stretch:75%]">{r.label}</span>
                      <span className="relative font-mono text-[10px] uppercase tracking-wider opacity-70">{r.min} {r.kind === "photo" ? "photos" : r.kind === "clip" ? "clips" : "pieces"}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step.id === "name" && (
              <>
                <Big>What should clients call you?</Big>
                <Hint>Your name or your studio name.</Hint>
                <BigInput autoFocus value={d.name ?? ""} onChange={(e) => up({ name: e.target.value })} placeholder="Aarav Mehta" autoComplete="name" />
              </>
            )}

            {step.id === "area" && (
              <>
                <Big>Where do you usually work?</Big>
                <Hint>Pick up to 3 areas. Clients search by area.</Hint>
                <div className="mt-8 flex flex-wrap gap-2">
                  {LOCATIONS.filter((l) => !l.includes("–")).map((l) => {
                    const on = d.areas.includes(l);
                    return (
                      <button
                        key={l}
                        type="button"
                        onClick={() => up({ areas: on ? d.areas.filter((a) => a !== l) : d.areas.length < 3 ? [...d.areas, l] : d.areas })}
                        className={cn("min-h-11 border px-4 text-[15px] transition-colors active:scale-[0.97]", on ? "border-primary bg-primary font-semibold text-primary-foreground" : "border-border text-foreground/75 hover:border-foreground/50")}
                      >
                        {l}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step.id === "work" && rule && (
              <>
                <Big>{rule.instruction}</Big>
                <Hint>
                  {rule.singleEvent ? "All from one event, so clients see how you cover a whole day. " : ""}
                  We add a small ROLLR watermark to every public image. Your originals stay private.
                </Hint>
                <div className="mt-6 flex items-baseline gap-3">
                  <motion.span key={d.uploads.length} initial={reduce ? false : { y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring.snappy} className={cn("display-xl text-7xl", progress.have >= rule.min ? "text-primary" : "text-foreground")}>
                    {Math.min(d.uploads.length, 99)}
                  </motion.span>
                  <span className="display-xl text-4xl text-foreground/35">/ {rule.min}</span>
                  {progress.have >= rule.min && <Check className="h-7 w-7 text-primary" />}
                </div>
                <div className="mt-6 grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                  {d.uploads.map((u, i) => (
                    <motion.div key={u.id} layout initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={spring.snappy} className="media-frame relative aspect-square bg-secondary">
                      <Image src={u.url} alt={u.name} fill sizes="120px" className="object-cover" unoptimized={u.url.startsWith("blob:")} />
                      <span className="absolute bottom-0.5 left-1 font-mono text-[8px] text-amber">{String(i + 1).padStart(2, "0")}A</span>
                      <button type="button" aria-label={`Remove ${u.name}`} onClick={() => up({ uploads: d.uploads.filter((x) => x.id !== u.id) })} className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center bg-black/60 text-paper">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </motion.div>
                  ))}
                  {d.uploads.length < rule.max && (
                    <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 border border-dashed border-foreground/30 text-foreground/60 hover:border-primary hover:text-primary active:scale-[0.97]">
                      <Plus className="h-6 w-6" />
                      <span className="font-mono text-[9px] uppercase">Add</span>
                    </button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept={rule.kind === "clip" ? "video/*,image/*" : "image/*,.heic,.heif"} multiple hidden onChange={(e) => onFiles(e.target.files)} />
                {rule.linkMin && (
                  <div className="mt-8">
                    <label htmlFor="film" className="font-mono text-[11px] uppercase tracking-wider text-foreground/55">And {rule.linkMin.label}</label>
                    <BigInput id="film" className="mt-2 text-xl sm:text-xl" value={d.filmLink ?? ""} onChange={(e) => up({ filmLink: e.target.value })} placeholder="youtube.com/watch?v=… or vimeo.com/…" inputMode="url" />
                  </div>
                )}
                <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-foreground/40">JPG, PNG or iPhone HEIC · up to {rule.max}</p>
              </>
            )}

            {step.id === "gallery" && (
              <>
                <Big>Link one full event.</Big>
                <Hint>A complete gallery or film from start to finish (Pixieset, Google Drive, Pic-Time, YouTube). Clients trust a whole day more than ten best shots. Required to go live.</Hint>
                <BigInput autoFocus value={d.galleryLink ?? ""} onChange={(e) => up({ galleryLink: e.target.value })} placeholder="yourname.pixieset.com/riya-kabir" inputMode="url" />
                {d.galleryLink && !parseGalleryLink(d.galleryLink) && <p className="mt-2 text-sm text-grease">That doesn’t look like a link yet.</p>}
              </>
            )}

            {step.id === "presence" && (
              <>
                <Big>Where can clients see more?</Big>
                <Hint>Instagram or a website. One is enough, and it shows on your page.</Hint>
                <label htmlFor="ig" className="mt-8 block font-mono text-[11px] uppercase tracking-wider text-foreground/55">Instagram</label>
                <BigInput id="ig" className="mt-1" value={d.instagram ?? ""} onChange={(e) => up({ instagram: e.target.value })} placeholder="@aaravfilms" autoCapitalize="none" />
                {d.instagram && !ig && <p className="mt-2 text-sm text-grease">Use just the handle, like @aaravfilms.</p>}
                <label htmlFor="web" className="mt-8 block font-mono text-[11px] uppercase tracking-wider text-foreground/55">or Website</label>
                <BigInput id="web" className="mt-1" value={d.website ?? ""} onChange={(e) => up({ website: e.target.value })} placeholder="aaravfilms.in" inputMode="url" autoCapitalize="none" />
              </>
            )}

            {step.id === "price" && (
              <>
                <Big>Your work starts from…</Big>
                <Hint>One number: your smallest real package. Clients filter by budget, so only briefs that fit will reach you. {guide.hint}</Hint>
                <div className="mt-8 flex items-baseline gap-2 border-b-2 border-foreground/25 focus-within:border-primary">
                  <span className="text-4xl font-bold text-foreground/50">₹</span>
                  <input
                    autoFocus
                    inputMode="numeric"
                    value={d.price ? d.price.toLocaleString("en-IN") : ""}
                    onChange={(e) => up({ price: Number(e.target.value.replace(/\D/g, "")) || undefined })}
                    placeholder={guide.suggested.toLocaleString("en-IN")}
                    className="h-20 w-full bg-transparent text-5xl font-bold outline-none placeholder:text-foreground/20"
                  />
                </div>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-foreground/45">You can add full packages later.</p>
              </>
            )}

            {step.id === "whatsapp" && (
              <>
                <Big>Your WhatsApp number.</Big>
                <div className="mt-4 flex items-start gap-3 border border-primary/50 p-4">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <p className="text-[15px] leading-relaxed">
                    <strong>Clients never see this.</strong> Briefs come to you first. You decide who gets your number by accepting.
                  </p>
                </div>
                <BigInput autoFocus type="tel" inputMode="tel" autoComplete="tel" value={d.whatsapp ?? ""} onChange={(e) => up({ whatsapp: e.target.value })} placeholder="+91 98xxx xxxxx" />
              </>
            )}

            {step.id === "busy" && (
              <>
                <Big>Already booked anywhere?</Big>
                <Hint>Tap the days you’re busy. Clients searching those dates won’t see you, so no wasted briefs.</Hint>
                <div className="mt-6"><BusyCalendar value={d.busy} onChange={(busy) => up({ busy })} /></div>
              </>
            )}

            {step.id === "cv" && (
              <>
                <Big>A little about your track record.</Big>
                <Hint>Optional. It turns your page into a proper CV. Skip and add later anytime.</Hint>
                <label htmlFor="since" className="mt-8 block font-mono text-[11px] uppercase tracking-wider text-foreground/55">Working since</label>
                <BigInput id="since" className="mt-1" inputMode="numeric" value={d.sinceYear ?? ""} onChange={(e) => up({ sinceYear: Number(e.target.value.replace(/\D/g, "").slice(0, 4)) || undefined })} placeholder="2018" />
                <label htmlFor="clients" className="mt-8 block font-mono text-[11px] uppercase tracking-wider text-foreground/55">Venues, brands or clients (comma separated)</label>
                <BigInput id="clients" className="mt-1 text-xl sm:text-xl" value={d.clients ?? ""} onChange={(e) => up({ clients: e.target.value })} placeholder="Taj Lands End, Soho House, Bacardi" />
                <label htmlFor="gear" className="mt-8 block font-mono text-[11px] uppercase tracking-wider text-foreground/55">Kit (optional)</label>
                <BigInput id="gear" className="mt-1 text-xl sm:text-xl" value={d.gear ?? ""} onChange={(e) => up({ gear: e.target.value })} placeholder="Sony A7 IV, 35mm f/1.4, DJI RS 3" />
              </>
            )}

            {step.id === "done" && (
              <>
                <Big>You’re ready to go live.</Big>
                <Hint>{PLAN_COPY.short} {PLAN_COPY.long.replace(PLAN_COPY.short, "")}</Hint>
                <div className="mt-8 border border-border">
                  {d.uploads[0] && (
                    <div className="media-frame relative aspect-[16/10] bg-secondary">
                      <Image src={d.uploads[0].url} alt="" fill sizes="600px" className="object-cover" unoptimized={d.uploads[0].url.startsWith("blob:")} />
                      <span className="absolute bottom-2 right-3 font-mono text-[10px] text-paper/80">ROLLR · @{ig ?? "you"}</span>
                    </div>
                  )}
                  <div className="p-5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-primary">{rule?.label} · {d.areas.slice(0, 2).join(" · ")}</p>
                    <p className="display-xl mt-1 text-5xl">{d.name || "Your name"}</p>
                    <p className="mt-2 font-mono text-sm">Starts from <span className="text-primary">₹{(d.price ?? 0).toLocaleString("en-IN")}</span></p>
                    <p className="mt-3 font-mono text-[11px] text-foreground/55">rollr.in/@{(ig ?? d.name ?? "you").toLowerCase().replace(/[^a-z0-9_]/g, "")}</p>
                  </div>
                </div>
                <ul className="mt-6 space-y-2 text-[14px] text-foreground/70">
                  <li>✓ {d.uploads.length} pieces, watermarked</li>
                  <li>✓ One full event linked</li>
                  <li>✓ WhatsApp kept private</li>
                </ul>
                <p className="mt-6 text-sm text-foreground/55">
                  Want to fine-tune packages, add chapters or more work? <Link href="/studio" className="text-primary underline-offset-4 hover:underline">Open Studio</Link>.
                </p>
              </>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Bottom action bar: big tap targets */}
      {step.id !== "role" && step.id !== "specialty" && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-8">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            {step.optional && (
              <button type="button" onClick={() => go(1)} className="h-14 px-5 font-semibold text-foreground/60 active:scale-[0.97]">
                Skip
              </button>
            )}
            <motion.button
              type="button"
              disabled={!canNext}
              onClick={() => (step.id === "done" ? undefined : go(1))}
              whileTap={canNext && !reduce ? { scale: 0.97 } : undefined}
              animate={{ opacity: canNext ? 1 : 0.35 }}
              transition={{ duration: duration.fast, ease: ease.out }}
              className="h-14 flex-1 bg-primary text-lg font-bold text-primary-foreground"
            >
              {step.id === "done" ? "Publish my page" : step.id === "work" && rule && !progress.done ? `${Math.max(0, rule.min - d.uploads.length)} more to go` : "Continue"}
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}
