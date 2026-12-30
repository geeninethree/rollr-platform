"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Pencil } from "lucide-react";
import { BusyCalendar } from "@/components/availability/busy-calendar";
import { ShareSheet } from "@/components/showcase/share-sheet";
import { SignupPhone } from "@/components/onboarding/signup-phone";
import { SignupWork } from "@/components/onboarding/signup-work";
import { useOnboardingDraft } from "@/components/onboarding/use-onboarding-draft";
import { areasForCities, CITIES, sameCity } from "@/lib/cities";
import { onboardingPublishIssue } from "@/lib/creator-listing";
import { spring } from "@/lib/motion";
import {
  normalizeHandle, normalizedPresence, onboardingGuide, onboardingHandle, onboardingPrice,
  onboardingRule, AVAILABILITY_STEP, ONBOARDING_ROLES, SIGNUP_DONE_STEP, workLinks, type OnboardingRole,
} from "@/lib/onboarding";
import { LAUNCH_FREE, PLAN_COPY } from "@/lib/plans";
import { rulesForRole } from "@/lib/portfolio-rules";
import { startsFrom } from "@/lib/pricing";
import { siteOrigin } from "@/lib/site";
import { draftToCreator, onboardingToStudio } from "@/lib/studio";
import { cn } from "@/lib/utils";

const TIME = ["About 2 min left", "About 2 min left", "About 90 sec left",
  "About 1 min left", "About 1 min left", "Almost done", "Last step"];
const INPUT = "min-h-12 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base outline-none focus:border-primary";
const PRIMARY = "flex min-h-12 w-full items-center justify-center rounded-sm bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50";
const OUTLINE = "inline-flex min-h-12 items-center justify-center rounded-md border border-input px-3 text-sm hover:border-primary";

function Chip({ picked, children, onClick }: {
  picked: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" aria-pressed={picked} onClick={onClick}
      className={cn(OUTLINE, "rounded-full", picked && "border-primary bg-primary text-primary-foreground")}>{children}</button>
  );
}

export function OnboardingFlow({ resume, demo }: { resume: boolean; demo: boolean }) {
  const reduce = useReducedMotion();
  const [uploading, setUploading] = useState(false);
  const { draft, patch, snapshot, ready, saving, error, retrySave, verify } = useOnboardingDraft(resume, uploading);
  const [editingHandle, setEditingHandle] = useState(false);
  const [cityQuery, setCityQuery] = useState<string | null>(null);
  const [share, setShare] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [direction, setDirection] = useState(1);

  const step = draft.step;
  const question = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (ready && !question.current?.parentElement?.contains(document.activeElement)) {
      question.current?.focus();
    }
  }, [ready, step]);
  const rule = onboardingRule(draft);
  const guide = rule && onboardingGuide(rule);
  const presence = normalizedPresence(draft.presence);
  const handle = onboardingHandle(draft);
  const verified = Boolean(snapshot);
  const done = step === SIGNUP_DONE_STEP;
  const published = Boolean(snapshot?.published);
  const issue = onboardingPublishIssue(draft, verified);
  const handleTaken = snapshot?.missing === "Choose another ROLLR link.";
  const missing = issue?.message || snapshot?.missing;
  const canNext = [
    Boolean(rule), Boolean(draft.name.trim() && CITIES.some((city) => sameCity(city.name, cityQuery ?? draft.city))),
    Boolean(presence && handle.length >= 2), verified, Boolean(rule) && !uploading,
    Boolean(onboardingPrice(draft.price)), true,
  ][step];

  function go(next: number) {
    setDirection(next >= step ? 1 : -1);
    patch({ step: next, ...(done && { submitted: false }) });
  }

  function selectRole(role: OnboardingRole) {
    const roles = draft.roles.includes(role) ? draft.roles.filter((value) => value !== role) : [...draft.roles, role];
    patch(roles[0] === draft.roles[0] ? { roles } : {
      roles, ruleIds: [], photos: [], clips: [], editSample: "pairs", filmLink: "", price: "", submitted: false,
    });
  }

  function toggleCategory(id: string) {
    patch((previous) => {
      const ruleIds = previous.ruleIds.includes(id)
        ? previous.ruleIds.filter((value) => value !== id)
        : [...previous.ruleIds, id];
      return {
        ...previous, ruleIds, submitted: false,
        ...(ruleIds[0] !== previous.ruleIds[0] && { photos: [], price: "" }),
      };
    });
  }

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canNext) return;
    setDirection(1);
    if (step === 2) {
      patch({ presence: presence ?? "", step: verified ? 4 : 3 });
    } else if (step === 4) {
      patch({ price: draft.price || String(guide?.suggested ?? ""), step: 5 });
    } else if (step === AVAILABILITY_STEP) {
      finish(draft.busyDates ?? []);
    } else {
      go(step + 1);
    }
  }

  function finish(busyDates: string[]) {
    setDirection(1);
    patch({ busyDates, submitted: true, step: SIGNUP_DONE_STEP });
  }

  if (!ready) return <div className="min-h-[100svh]" />;

  const title = [
    "What do you do?", "Your name and city", "Instagram or website",
    "Your WhatsApp number", rule?.kind === "clip" ? "Your best films" : rule?.kind === "before_after" ? "Your best edits" : "Your best photos",
    "Your starting price", "Any dates booked?", published ? "You’re live." : missing ? "You’re almost live." : "Getting your page ready",
  ][step];

  const creator = done ? draftToCreator(onboardingToStudio(draft)) : null;
  const origin = demo ? window.location.origin : siteOrigin();
  const path = `/@${handle}`;
  const url = `${origin}${path}`;
  const roleNames = draft.roles.map((role) => ONBOARDING_ROLES.find(({ id }) => id === role)?.label).join(" · ");
  const previewPhotos = draft.photos.slice(0, 3);
  const previewClips = done ? workLinks(draft.clips).slice(0, 3) : [];
  const roleRules = draft.roles[0] ? rulesForRole(draft.roles[0]) : [];
  const price = creator ? startsFrom(creator.pricing_packages, draft.roles[0] === "editor" ? "edit" : "shoot") : 0;
  const fullPreview = price ? `Starts from ₹${price.toLocaleString("en-IN")}` : "";

  return (
    <div className="min-h-[100svh]">
      <div role="progressbar" aria-label="Signup progress" aria-valuenow={Math.min(step + 1, SIGNUP_DONE_STEP)} aria-valuemax={SIGNUP_DONE_STEP}
        className="h-[3px] overflow-hidden bg-line">
        <motion.div className="h-full origin-left bg-primary" style={{ width: "100%" }}
          animate={{ scaleX: Math.min(step + 1, SIGNUP_DONE_STEP) / SIGNUP_DONE_STEP }} transition={reduce ? { duration: 0 } : spring.sheet} />
      </div>
      <div className="mx-auto w-full max-w-[560px] px-5 pb-12 pt-4 sm:px-8">
        <header className="mb-7 flex h-12 items-center justify-between">
          {step > 0 && !published ? (
            <button type="button" aria-label="Back" onClick={() => go(step - 1)} disabled={uploading || Boolean(snapshot?.listingId)}
              className="-ml-2 grid h-12 w-12 place-items-center disabled:opacity-40">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : <Link href="/" className="flex min-h-12 items-center font-semibold">ROLLR</Link>}
          {!done && <span className="font-mono text-sm text-paper-dim">{TIME[step]}</span>}
        </header>
        <motion.section key={step} aria-labelledby="signup-title"
          initial={reduce ? false : { opacity: 0.72, x: direction * 12 }}
          animate={{ opacity: 1, x: 0 }} transition={reduce ? { duration: 0 } : spring.sheet}
          className="min-h-[27rem] space-y-6 rounded-xl">
          <h1 id="signup-title" tabIndex={-1} ref={question} className="editorial-title">{title}</h1>
          {step === 3 && !verified ? (
            <SignupPhone name={draft.name} onVerified={verify} />
          ) : done ? (
            <>
              {missing && !published && <p role="status" className="text-paper-dim">{missing}</p>}
              <div aria-label="Showcase preview" className="overflow-hidden rounded-xl border border-line bg-secondary">
                {previewPhotos.length > 0 && (
                  <div className="grid grid-flow-col auto-cols-fr gap-px bg-line">
                    {previewPhotos.map((photo) => (
                      <div key={photo.url} className="relative aspect-[4/5]">
                        <Image src={photo.url} alt={photo.name} fill sizes="160px" unoptimized className="object-cover" />
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-2 p-4">
                  <p className="display-xl break-words text-3xl">{draft.name}</p>
                  <p className="text-sm text-paper-dim">{roleNames} · {draft.city}</p>
                  {fullPreview && <p className="font-mono text-sm text-primary">{fullPreview}</p>}
                  {previewClips.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {previewClips.map((link, index) => (
                        <a key={link} href={link} target="_blank" rel="noreferrer" className={OUTLINE}>
                          {draft.roles[0] === "editor" ? "Reel" : "Clip"} {index + 1}
                        </a>
                      ))}
                    </div>
                  )}
                  <p className="break-all font-mono text-sm text-paper-dim">rollr.in{path}</p>
                </div>
              </div>
              {published ? (
                <div className="space-y-3">
                  <Link href={path} className={PRIMARY}>View my page</Link>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={OUTLINE} onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(url);
                        setCopyStatus("Link copied.");
                      } catch {
                        setCopyStatus(url);
                      }
                    }}>Copy link</button>
                    <a href={`https://wa.me/?text=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" className={OUTLINE}>Send on WhatsApp</a>
                    <button type="button" className={OUTLINE} onClick={() => setShare(true)}>QR & story image</button>
                  </div>
                  {copyStatus && <p role="status" className="break-all text-sm">{copyStatus}</p>}
                  <Link href="/studio" className={OUTLINE}>Open Studio</Link>
                  <button type="button" className={OUTLINE} onClick={() => {
                    setCopyStatus("");
                    void verify(true).catch((err: Error) => setCopyStatus(err.message));
                  }}>Start another listing</button>
                  <ShareSheet open={share} onClose={() => setShare(false)} url={url} handle={handle}
                    name={draft.name} line={fullPreview || roleNames} downloadsOnly />
                </div>
              ) : missing && !snapshot?.listingId ? (
                <button type="button" className={PRIMARY} onClick={() => {
                  if (handleTaken && !issue) setEditingHandle(true);
                  go(issue?.step ?? 2);
                }}>Finish my page</button>
              ) : snapshot?.listingId ? <Link href="/studio" className={PRIMARY}>Open Studio</Link> :
                <p role="status" className="text-sm text-paper-dim">Saving your work…</p>}
            </>
          ) : (
            <form onSubmit={next} className="space-y-5">
              {step === 0 && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {ONBOARDING_ROLES.map(({ id, label }) => (
                      <Chip key={id} picked={draft.roles.includes(id)} onClick={() => selectRole(id)}>{label}</Chip>
                    ))}
                  </div>
                  {roleRules.length > 1 && (
                    <fieldset aria-describedby="signup-category-hint">
                      <legend className="mb-1 font-semibold">What do you photograph?</legend>
                      <p id="signup-category-hint" className="mb-3 text-sm text-paper-dim">
                        Pick all that apply. Your first pick sets your portfolio requirements and price guide.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {roleRules.map((item) => (
                          <Chip key={item.id} picked={draft.ruleIds.includes(item.id)} onClick={() => toggleCategory(item.id)}>
                            {item.label}
                          </Chip>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </>
              )}
              {step === 1 && (
                <>
                  <input aria-label="Your name" placeholder="Your name"
                    autoFocus autoComplete="name" enterKeyHint="next" maxLength={80} className={INPUT}
                    value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
                  <label className="block space-y-1 text-sm text-paper-dim">
                    <span>City</span>
                    {CITIES.length > (6 as number) ? (
                      <>
                        <input list="signup-cities" value={cityQuery ?? draft.city} autoComplete="address-level2"
                          onChange={(event) => {
                            const value = event.target.value;
                            setCityQuery(value);
                            if (CITIES.some(({ name }) => name === value) && value !== draft.city) {
                              patch({ city: value, area: undefined });
                            }
                          }} className={INPUT} />
                        <datalist id="signup-cities">{CITIES.map(({ name }) => <option key={name} value={name} />)}</datalist>
                      </>
                    ) : (
                      <select autoComplete="address-level2" value={draft.city} className={INPUT}
                        onChange={(event) => patch({ city: event.target.value, area: undefined })}>
                        {CITIES.map(({ name }) => <option key={name} value={name} className="bg-ink">{name}</option>)}
                      </select>
                    )}
                  </label>
                  <label className="block space-y-1 text-sm text-paper-dim">
                    <span>Area (optional)</span>
                    <select value={draft.area ?? ""} className={INPUT}
                      onChange={(event) => patch({ area: event.target.value || undefined })}>
                      <option value="" className="bg-ink">Choose an area</option>
                      {areasForCities([draft.city]).map((area) => (
                        <option key={area} value={area} className="bg-ink">{area}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              {step === 2 && (
                <>
                  <input aria-label="Instagram or website" placeholder="@handle or website"
                    autoFocus={!editingHandle} autoComplete="off" inputMode="url" autoCapitalize="none" spellCheck={false}
                    enterKeyHint="next" className={INPUT} maxLength={1024}
                    value={draft.presence} onChange={(event) => patch({ presence: event.target.value })} />
                  {editingHandle ? (
                    <label className="flex min-h-12 items-center rounded-md border border-line px-3 font-mono text-sm focus-within:border-primary">
                      <span className="shrink-0 text-paper-dim">rollr.in/@</span>
                      <input aria-label="Your ROLLR handle" autoFocus className="h-12 min-w-0 grow bg-transparent outline-none"
                        autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="next"
                        placeholder={handle} value={draft.handle} onChange={(event) => patch({ handle: normalizeHandle(event.target.value) })} />
                    </label>
                  ) : (
                    <button type="button" onClick={() => setEditingHandle(true)} aria-label="Edit your ROLLR link"
                      className="flex min-h-12 max-w-full items-center gap-2 text-left font-mono text-sm text-primary">
                      <span className="break-all">rollr.in/@{handle}</span><Pencil className="h-4 w-4 shrink-0" />
                    </button>
                  )}
                  {handleTaken && handle === (snapshot?.draft && onboardingHandle(snapshot.draft)) &&
                    <p role="status" className="text-sm text-paper-dim">That link is taken. Try a different handle.</p>}
                </>
              )}
              {step === 3 && <p className="text-sm text-paper-dim">Your WhatsApp number is verified and private.</p>}
              {step === 4 && rule && <SignupWork draft={draft} rule={rule} patch={patch} busy={uploading} onBusy={setUploading} />}
              {step === 5 && guide && (
                <>
                  <label className="flex min-h-14 items-center gap-2 rounded-md border border-line px-3 font-mono text-xl focus-within:border-primary">
                    <span>₹</span>
                    <input aria-label="Starting price in rupees" autoFocus inputMode="numeric" enterKeyHint="done"
                      className="h-14 min-w-0 grow bg-transparent outline-none" value={draft.price}
                      onChange={(event) => patch({ price: event.target.value.replace(/\D/g, "").slice(0, 9) })} />
                  </label>
                  <p className="text-sm text-paper-dim">{guide.hint}</p>
                  <div className="flex flex-wrap gap-2 font-mono">
                    {[0.75, 1, 1.25].map((factor) => {
                      const amount = Math.max(500, Math.round(guide.suggested * factor / 500) * 500);
                      return <Chip key={factor} picked={onboardingPrice(draft.price) === amount}
                        onClick={() => patch({ price: String(amount) })}>₹{amount.toLocaleString("en-IN")}</Chip>;
                    })}
                  </div>
                  <p className="text-sm text-paper-dim">{PLAN_COPY.listing}</p>
                  {!LAUNCH_FREE && <p className="text-sm text-paper-dim">{PLAN_COPY.early}</p>}
                </>
              )}
              {step === AVAILABILITY_STEP && (
                <div className="space-y-3 rounded-xl border border-line p-3">
                  <p className="text-sm text-paper-dim">Tap any days you’re booked. If you’re free, just confirm.</p>
                  <BusyCalendar value={draft.busyDates ?? []} onChange={(busyDates) => patch({ busyDates })} />
                </div>
              )}
              <div className="pt-2">
                <button type="submit" disabled={!canNext} className={PRIMARY}>
                  {uploading ? "Uploading…" : step === AVAILABILITY_STEP
                    ? draft.busyDates?.length ? "Confirm booked dates" : "I'm free, continue"
                    : "Continue"}
                </button>
              </div>
              {step === 0 && !verified && (
                <button type="button" onClick={() => go(3)} className="min-h-12 text-sm text-paper-dim underline">
                  Already started? Sign in with WhatsApp
                </button>
              )}
            </form>
          )}
          {error && (
            <div role="alert" className="space-y-2 text-sm">
              <p>{error}</p>
              <button type="button" onClick={() => void retrySave()} className={OUTLINE}>Try again</button>
            </div>
          )}
          {!error && saving && !done && <p role="status" className="text-sm text-paper-dim">Saving…</p>}
        </motion.section>
      </div>
    </div>
  );
}
