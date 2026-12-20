"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { BookmarkCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/sheet";
import { spring } from "@/lib/motion";
import { BUDGET_BANDS, bandById, fitsBudget } from "@/lib/budget";
import { isAvailabilityStale, isBusy, shortDay, STALE_AVAILABILITY_LABEL } from "@/lib/busy-dates";
import { displayPriceForMode, formatPriceInr } from "@/lib/format";
import { briefTypeLabel, hasService, isHybrid } from "@/lib/format";
import {
  clearSavedClientBrief,
  getSavedClientBrief,
  saveClientBrief,
} from "@/lib/client-brief";
import { Turnstile } from "@/components/security/turnstile";
import { SHOOT_CATEGORIES, EDIT_SPECIALTIES } from "@/lib/categories";
import { areasForCities, CITIES, LOCATIONS } from "@/lib/cities";
import { ClientOnboarding } from "@/components/onboarding/client-onboarding";
import type { BriefPrefill } from "@/lib/brief-prefill";
import { CONTACT_HINT } from "@/lib/brief-thread";
import type { BriefType, CreatorCardModel } from "@/lib/types";
import { cn } from "@/lib/utils";

type SendBriefDialogProps = {
  creator: CreatorCardModel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultBriefType?: BriefType;
  presetEventDate?: string;
  prefill?: BriefPrefill;
  surface?: "shoot" | "edit";
};

function allowedBriefTypes(creator: CreatorCardModel): BriefType[] {
  const types: BriefType[] = [];
  if (hasService(creator, "shoot")) types.push("shoot");
  if (hasService(creator, "edit")) types.push("edit");
  if (isHybrid(creator)) types.push("full_package");
  return types;
}

function defaultType(
  creator: CreatorCardModel,
  preferred?: BriefType,
  surface?: "shoot" | "edit"
): BriefType {
  const allowed = allowedBriefTypes(creator);
  if (preferred && allowed.includes(preferred)) return preferred;
  if (surface === "edit" && allowed.includes("edit")) return "edit";
  if (surface === "shoot" && allowed.includes("shoot")) return "shoot";
  return allowed[0] ?? "shoot";
}

export function SendBriefDialog({
  creator,
  open,
  onOpenChange,
  defaultBriefType,
  presetEventDate,
  prefill,
  surface,
}: SendBriefDialogProps) {
  const allowed = useMemo(() => allowedBriefTypes(creator), [creator]);
  const reduce = useReducedMotion();
  const defaultLocation = creator.sub_regions[0] ?? creator.cities[0] ?? CITIES[0].name;
  const cityLocations = useMemo(() => [
    ...areasForCities(creator.cities),
    ...creator.cities,
  ], [creator.cities]);

  const [briefType, setBriefType] = useState<BriefType>(
    defaultType(creator, defaultBriefType, surface)
  );
  const [verified, setVerified] = useState<boolean | null>(null);
  const briefForm = useRef<HTMLFormElement>(null);
  const [eventDate, setEventDate] = useState(presetEventDate ?? "");
  const [location, setLocation] = useState(defaultLocation);
  const [category, setCategory] = useState(
    surface === "edit"
      ? (creator.edit_specialties?.[0] ?? creator.categories[0] ?? "Wedding")
      : (creator.categories[0] ?? "Wedding")
  );
  const [budget, setBudget] = useState("");
  const [budgetBand, setBudgetBand] = useState("");
  const [message, setMessage] = useState("");
  const [saveForNext, setSaveForNext] = useState(false);
  const [usingSaved, setUsingSaved] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [tsToken, setTsToken] = useState("");
  const [challenge, setChallenge] = useState(0);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!open) return;

    setBriefType(defaultType(creator, defaultBriefType, surface));
    setSubmittedId(null);
    setError("");
    setConsent(false);
    setBudgetBand("");
    setTsToken("");
    setChallenge((value) => value + 1);

    const saved = getSavedClientBrief();
    if (prefill) {
      setBudget(prefill.budget);
      setMessage(prefill.notes);
      setEventDate(prefill.date);
      setLocation(prefill.city || defaultLocation);
      setSaveForNext(false);
      setUsingSaved(false);
    } else if (saved) {
      setBudget(saved.budget);
      setMessage(saved.message);
      setEventDate(presetEventDate || saved.event_date || "");
      const knownLocation = LOCATIONS.includes(saved.location) ||
        CITIES.some(({ name }) => name === saved.location);
      setLocation(saved.location && (!knownLocation || cityLocations.includes(saved.location))
        ? saved.location
        : defaultLocation);
      setSaveForNext(true);
      setUsingSaved(true);
    } else {
      setBudget("");
      setMessage("");
      setEventDate(presetEventDate ?? "");
      setLocation(defaultLocation);
      setSaveForNext(false);
      setUsingSaved(false);
    }

    setCategory(
      prefill?.style || (surface === "edit"
        ? (creator.edit_specialties?.[0] ?? creator.categories[0] ?? "Wedding")
        : (creator.categories[0] ?? "Wedding"))
    );
  }, [open, creator, cityLocations, defaultBriefType, defaultLocation, presetEventDate, prefill, surface]);

  useEffect(() => {
    if (submittedId) successHeading.current?.focus();
  }, [submittedId]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setVerified(null);
    fetch("/api/auth-phone/status", { signal: controller.signal })
      .then((response) => response.json())
      .then((result) => { if (!controller.signal.aborted) setVerified(result.verified === true); })
      .catch(() => { if (!controller.signal.aborted) setVerified(false); });
    return () => controller.abort();
  }, [open]);

  const finishVerification = useCallback(() => setVerified(true), []);

  useEffect(() => {
    if (verified) briefForm.current?.focus();
  }, [verified]);

  const startsFromPrice = displayPriceForMode(
    creator,
    briefType === "full_package" ? "both" : briefType,
    category ? [category] : undefined
  );
  const band = bandById(budgetBand);
  const budgetMismatch = Boolean(band) && !fitsBudget(startsFromPrice, band);
  const dateBusy = Boolean(eventDate) && isBusy(creator.busy_dates, eventDate);
  const stale = isAvailabilityStale(creator.availability_confirmed_at);

  const categoryOptions =
    briefType === "edit"
      ? Array.from(
          new Set([...(creator.edit_specialties ?? []), ...EDIT_SPECIALTIES])
        )
      : Array.from(new Set([...creator.categories, ...SHOOT_CATEGORIES]));
  const locationOptions = Array.from(new Set([
    ...cityLocations,
    defaultLocation,
    location,
    "Remote",
  ])).filter(Boolean);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setError("");
    if (!message.trim()) {
      setError("Tell us what you need.");
      return;
    }
    if (!consent) {
      setError("Please tick the box to share your details with them.");
      return;
    }
    if (dateBusy) {
      setError("They’re booked on that date. Pick another date.");
      return;
    }
    if (budgetMismatch) {
      setError("Your budget is below their starting price. Increase it to send an enquiry.");
      return;
    }
    if (message.trim().length > 4000) {
      setError("Keep your event details under 4,000 characters.");
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creator_id: creator.id,
          brief_type: briefType,
          event_date: eventDate,
          location,
          category: categoryOptions.includes(category) ? category : categoryOptions[0],
          budget: band ? band.label : budget,
          budget_band: band?.id,
          message,
          turnstile: tsToken,
          consent,
        }),
      });
      const result = (await res.json().catch(() => ({}))) as {
        ok?: boolean; id?: string; error?: string;
      };
      if (res.status === 401) {
        setVerified(false);
        return;
      }
      if (!res.ok || !result.ok || !result.id) {
        setError(result.error || "Couldn’t send your enquiry. Try again.");
        return;
      }
      if (saveForNext) {
        setUsingSaved(saveClientBrief({
          location,
          budget,
          message,
          event_date: eventDate,
        }));
      } else if (usingSaved) {
        clearSavedClientBrief();
        setUsingSaved(false);
      }
      setSubmittedId(result.id);
    } catch {
      setError("Couldn’t send your enquiry. Check your connection and try again.");
    } finally {
      inFlight.current = false;
      setSubmitting(false);
      setTsToken("");
      setChallenge((value) => value + 1);
    }
  }

  const firstName = creator.full_name.split(" ")[0] || "they";

  function clearSaved() {
    clearSavedClientBrief();
    setUsingSaved(false);
    setBudget("");
    setMessage("");
    setEventDate(presetEventDate ?? "");
    setSaveForNext(false);
  }

  return (
    <Sheet
      open={open}
      onClose={() => onOpenChange(false)}
      dismissable={!submitting}
      labelledBy="send-brief-title"
      header={
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 pb-4 pt-3 sm:px-6 sm:pt-6">
              <div>
                <p className="text-overline text-primary">
                  Hire on ROLLR
                </p>
                <h2
                  id="send-brief-title"
                  ref={successHeading}
                  tabIndex={-1}
                  className="mt-1 text-2xl"
                >
                  {submittedId
                    ? "Enquiry sent"
                    : `Send enquiry to ${creator.full_name}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !submitting && onOpenChange(false)}
                className="min-h-11 min-w-11 rounded-sm p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label="Close dialog"
                disabled={submitting}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
      }
    >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
        {submittedId ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Track your enquiry and reply to {firstName} in My enquiries.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="min-h-11">
                <a href={`/my-briefs/${submittedId}`}>View enquiry</a>
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : verified === null ? (
          <p role="status" className="text-sm text-muted-foreground">Checking your details…</p>
        ) : !verified ? (
          <ClientOnboarding onVerified={finishVerification} />
        ) : (
          <form ref={briefForm} tabIndex={-1} aria-label="Event details"
            onSubmit={(e) => void onSubmit(e)} className="space-y-4">
            {usingSaved && (
              <div className="flex items-start justify-between gap-3 rounded-sm border border-border bg-background/50 px-3 py-2.5 text-sm">
                <div className="flex gap-2 text-muted-foreground">
                  <BookmarkCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <p>
                    <span className="font-medium text-foreground">
                      Using your saved details
                    </span>
                    . Edit any field below — changes can be saved again on submit.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearSaved}
                  className="min-h-11 min-w-11 shrink-0 font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Clear
                </button>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-overline text-muted-foreground">
                Event or job type
              </p>
              <div className="flex flex-wrap gap-2">
                {allowed.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={briefType === t}
                    onClick={() => setBriefType(t)}
                    className={cn(
                      "relative min-h-11 rounded-full border px-3 py-1.5 font-mono text-sm uppercase tracking-wider transition-colors duration-200 motion-safe:active:scale-[0.97]",
                      briefType === t
                        ? "border-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {briefType === t && (
                      <motion.span
                        layoutId={reduce ? undefined : "brief-type-highlight"}
                        className="absolute inset-0 -z-0 rounded-full bg-primary"
                        transition={spring.snappy}
                      />
                    )}
                    <span className="relative">{briefTypeLabel(t)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-muted-foreground"
                  htmlFor="event-date"
                >
                  Event / delivery date
                </label>
                <Input
                  id="event-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="min-h-11 bg-background/50"
                />
                {eventDate && (
                  <p
                    className={cn(
                      "font-mono text-sm uppercase tracking-wider",
                      dateBusy || stale ? "text-paper" : "text-primary"
                    )}
                    aria-live="polite"
                  >
                    {dateBusy
                      ? <><span className="text-grease" aria-hidden>● </span>Booked on {shortDay(eventDate)}</>
                      : stale ? STALE_AVAILABILITY_LABEL : `● Free on ${shortDay(eventDate)}`}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-muted-foreground"
                  htmlFor="location"
                >
                  Location
                </label>
                <select
                  id="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="flex h-11 w-full rounded-sm border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-muted-foreground"
                  htmlFor="category"
                >
                  Category
                </label>
                <select
                  id="category"
                  value={categoryOptions.includes(category) ? category : categoryOptions[0]}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-11 w-full rounded-sm border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  className="text-sm font-medium text-muted-foreground"
                  htmlFor="budget"
                >
                  Budget
                </label>
                {prefill ? (
                  <Input id="budget" value={budget} maxLength={80} onChange={(event) => setBudget(event.target.value)}
                    className="min-h-11 bg-background/50" />
                ) : <select
                  id="budget"
                  value={budgetBand}
                  onChange={(e) => setBudgetBand(e.target.value)}
                  className="flex h-11 w-full rounded-sm border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Not sure yet</option>
                  {BUDGET_BANDS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>}
                {budgetMismatch && (
                  <p className="font-mono text-sm text-paper" aria-live="polite">
                    <span className="text-grease" aria-hidden>● </span>Starts from {formatPriceInr(startsFromPrice)}, above this budget.
                  </p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  className="text-sm font-medium text-muted-foreground"
                  htmlFor="message"
                >
                  What do you need?
                </label>
                <textarea
                  id="message"
                  required
                  rows={4}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Venue, hours, photos or videos needed, links to examples…"
                  className="flex w-full rounded-sm border border-input bg-background/50 px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-sm border border-border bg-background/40 px-3 py-2.5 text-sm">
              <input
                type="checkbox"
                checked={saveForNext}
                onChange={(e) => setSaveForNext(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
              />
              <span>
                <span className="font-medium text-foreground">
                  Save these details for next time
                </span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Saves your name, WhatsApp number, email, location, budget and event details on this device for your next enquiry.
                </span>
              </span>
            </label>

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            <p className="text-sm text-muted-foreground">{CONTACT_HINT}.</p>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-muted-foreground">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
              />
              <span>
                Share my name and event details with {firstName}, and my WhatsApp number after they accept.
              </span>
            </label>
            <a href="/privacy" className="inline-flex min-h-11 items-center text-sm underline underline-offset-2">Privacy</a>
            <Turnstile key={challenge} onToken={setTsToken} action="brief" />
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                type="submit"
                className="h-11 w-full font-semibold sm:w-auto"
                disabled={submitting || dateBusy || budgetMismatch}
              >
                {submitting ? "Sending…" : "Send enquiry"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:w-auto"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Badge
                variant="secondary"
                className="self-start text-sm sm:ml-auto sm:self-center"
              >
                {briefTypeLabel(briefType)}
              </Badge>
            </div>
          </form>
        )}
        </div>
    </Sheet>
  );
}
