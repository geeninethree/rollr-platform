"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { BookmarkCheck, FileText, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/sheet";
import { spring } from "@/lib/motion";
import { BUDGET_BANDS, bandById, fitsBudget } from "@/lib/budget";
import { isBusy, shortDay } from "@/lib/busy-dates";
import { displayPriceForMode, formatPriceInr } from "@/lib/format";
import { briefTypeLabel, hasService, isHybrid } from "@/lib/format";
import {
  clearSavedClientBrief,
  getSavedClientBrief,
  saveClientBrief,
} from "@/lib/client-brief";
import { Turnstile } from "@/components/security/turnstile";
import { SHOOT_CATEGORIES, EDIT_SPECIALTIES } from "@/lib/categories";
import { CITIES, LOCATIONS } from "@/lib/cities";
import { normalizePhone } from "@/lib/auth-phone/shared";
import type { BriefType, CreatorCardModel } from "@/lib/types";
import { cn } from "@/lib/utils";

type SendBriefDialogProps = {
  creator: CreatorCardModel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultBriefType?: BriefType;
  presetEventDate?: string;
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
  surface,
}: SendBriefDialogProps) {
  const allowed = useMemo(() => allowedBriefTypes(creator), [creator]);
  const reduce = useReducedMotion();
  const defaultLocation = creator.sub_regions[0] ?? creator.cities[0] ?? CITIES[0].name;

  const [briefType, setBriefType] = useState<BriefType>(
    defaultType(creator, defaultBriefType, surface)
  );
  const [clientName, setClientName] = useState("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
  const [clientEmail, setClientEmail] = useState("");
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
    if (saved && (saved.client_name || saved.client_whatsapp)) {
      setClientName(saved.client_name);
      setClientWhatsapp(saved.client_whatsapp);
      setClientEmail(saved.client_email);
      setBudget(saved.budget);
      setMessage(saved.message);
      setEventDate(presetEventDate || saved.event_date || "");
      setLocation(saved.location || defaultLocation);
      setSaveForNext(true);
      setUsingSaved(true);
    } else {
      setClientName("");
      setClientWhatsapp("");
      setClientEmail("");
      setBudget("");
      setMessage("");
      setEventDate(presetEventDate ?? "");
      setLocation(defaultLocation);
      setSaveForNext(false);
      setUsingSaved(false);
    }

    setCategory(
      surface === "edit"
        ? (creator.edit_specialties?.[0] ?? creator.categories[0] ?? "Wedding")
        : (creator.categories[0] ?? "Wedding")
    );
  }, [open, creator, defaultBriefType, defaultLocation, presetEventDate, surface]);

  useEffect(() => {
    if (submittedId) successHeading.current?.focus();
  }, [submittedId]);

  const startsFromPrice = displayPriceForMode(
    creator,
    briefType === "edit" ? "edit" : "shoot"
  );
  const band = bandById(budgetBand);
  const budgetMismatch = Boolean(band) && !fitsBudget(startsFromPrice, band);
  const dateBusy = Boolean(eventDate) && isBusy(creator.busy_dates, eventDate);

  const categoryOptions =
    briefType === "edit"
      ? Array.from(
          new Set([...(creator.edit_specialties ?? []), ...EDIT_SPECIALTIES])
        )
      : Array.from(new Set([...creator.categories, ...SHOOT_CATEGORIES]));
  const locationOptions = Array.from(new Set([...LOCATIONS, ...creator.cities, location, "Remote"])).filter(Boolean);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setError("");
    if (!clientName.trim() || !clientWhatsapp.trim() || !message.trim()) {
      setError("Name, WhatsApp, and a short brief are required.");
      return;
    }
    if (!/^\d{11,15}$/.test(normalizePhone(clientWhatsapp))) {
      setError("Enter a valid WhatsApp number with the country code.");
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
      setError("This budget is below their starting price, so they won’t be sent this brief.");
      return;
    }
    if (message.trim().length > 4000) {
      setError("Brief is too long (max 4000 characters).");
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
          client_name: clientName,
          client_whatsapp: clientWhatsapp,
          client_email: clientEmail,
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
      if (!res.ok || !result.ok || !result.id) {
        setError(result.error || "Could not send brief. Please try again.");
        return;
      }
      if (saveForNext) {
        setUsingSaved(saveClientBrief({
          client_name: clientName,
          client_whatsapp: clientWhatsapp,
          client_email: clientEmail,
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
      setError("Could not send brief. Check your connection and try again.");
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
    setClientName("");
    setClientWhatsapp("");
    setClientEmail("");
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
                    ? "Brief sent"
                    : `Send brief to ${creator.full_name}`}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {submittedId
                    ? `If ${firstName} can take it, they'll WhatsApp you on the number you shared. You negotiate and pay them directly — 0% to ROLLR.`
                    : "Share what you need and your WhatsApp. They only message you if they accept — no spam, no public phone list."}
                </p>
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
            <div className="flex items-start gap-3 rounded-sm border border-primary/30 bg-primary/10 p-4">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="space-y-2 text-sm">
                <p className="font-medium text-foreground">
                  Waiting for {creator.full_name} to reply
                </p>
                <p className="text-muted-foreground">
                  <strong className="text-foreground">Watch WhatsApp</strong> —
                  that&apos;s where they&apos;ll message you if they take the
                  job. Creators usually reply within 24–48 hours.
                </p>
                <p className="text-xs text-muted-foreground">
                  They&apos;ll also see this in their ROLLR Inbox. No need for
                  you to chase their public number.
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Ref{" "}
                  <span className="font-mono">{submittedId.slice(0, 8)}…</span>
                    {usingSaved
                    ? " · Your details were saved for the next brief."
                    : ""}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                className="min-h-11 font-semibold sm:min-h-9"
                onClick={() => onOpenChange(false)}
              >
                Done
              </Button>
              <Button asChild variant="outline" className="min-h-11 sm:min-h-9">
                <a href="/">Browse more creators</a>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
            {usingSaved && (
              <div className="flex items-start justify-between gap-3 rounded-sm border border-border bg-background/50 px-3 py-2.5 text-xs">
                <div className="flex gap-2 text-muted-foreground">
                  <BookmarkCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <p>
                    <span className="font-medium text-foreground">
                      Using your saved brief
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
                Brief type
              </p>
              <div className="flex flex-wrap gap-2">
                {allowed.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={briefType === t}
                    onClick={() => setBriefType(t)}
                    className={cn(
                      "relative min-h-11 rounded-sm border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors duration-200 motion-safe:active:scale-[0.97] sm:min-h-9",
                      briefType === t
                        ? "border-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {briefType === t && (
                      <motion.span
                        layoutId={reduce ? undefined : "brief-type-highlight"}
                        className="absolute inset-0 -z-0 bg-primary"
                        transition={spring.snappy}
                      />
                    )}
                    <span className="relative">{briefTypeLabel(t)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="client-name"
                >
                  Your name
                </label>
                <Input
                  id="client-name"
                  autoComplete="name"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Full name"
                  className="bg-background/50"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="client-wa"
                >
                  Your WhatsApp
                </label>
                <Input
                  id="client-wa"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  placeholder="+91 98xxx xxxxx"
                  className="bg-background/50"
                />
                <p className="text-[10px] text-muted-foreground">
                  Shared with the creator so they can reply.
                </p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="client-email"
                >
                  Email (optional)
                </label>
                <Input
                  id="client-email"
                  type="email"
                  autoComplete="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="bg-background/50"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="event-date"
                >
                  Event / delivery date
                </label>
                <Input
                  id="event-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="bg-background/50"
                />
                {eventDate && (
                  <p
                    className={cn(
                      "font-mono text-[10px] uppercase tracking-wider",
                      dateBusy ? "text-paper" : "text-primary"
                    )}
                    aria-live="polite"
                  >
                    {dateBusy
                      ? <><span className="text-grease" aria-hidden>● </span>Booked on {shortDay(eventDate)}</>
                      : `● Free on ${shortDay(eventDate)}`}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="location"
                >
                  Location
                </label>
                <select
                  id="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="flex h-11 w-full rounded-sm border sm:h-9 border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="category"
                >
                  Category
                </label>
                <select
                  id="category"
                  value={categoryOptions.includes(category) ? category : categoryOptions[0]}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-11 w-full rounded-sm border sm:h-9 border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="budget"
                >
                  Budget
                </label>
                <select
                  id="budget"
                  value={budgetBand}
                  onChange={(e) => setBudgetBand(e.target.value)}
                  className="flex h-11 w-full rounded-sm border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:h-9"
                >
                  <option value="">Not sure yet</option>
                  {BUDGET_BANDS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
                {budgetMismatch && (
                  <p className="font-mono text-[11px] text-paper" aria-live="polite">
                    <span className="text-grease" aria-hidden>● </span>Starts from {formatPriceInr(startsFromPrice)}, above this budget.
                  </p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  className="text-xs font-medium text-muted-foreground"
                  htmlFor="message"
                >
                  Brief
                </label>
                <textarea
                  id="message"
                  required
                  rows={4}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hours, deliverables, venue, links to refs…"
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
                  Save my details for next time
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Stores name, WhatsApp, email, location, budget, and brief text
                  on this device only — autofills the next Send brief.
                </span>
              </span>
            </label>

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 rounded-sm border border-border bg-background/40 px-3 py-2 text-[11px] text-muted-foreground">
              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
              No public phone numbers. WhatsApp opens for the creator only after
              accept.
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs text-muted-foreground">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
              />
              <span>
                Share my name, WhatsApp, email (if given) and brief with {firstName} so they can reply to this
                request. <a href="/privacy" className="underline underline-offset-2">Privacy</a>
              </span>
            </label>
            <Turnstile key={challenge} onToken={setTsToken} action="brief" />
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                type="submit"
                className="h-11 w-full font-semibold sm:h-9 sm:w-auto"
                disabled={submitting || dateBusy || budgetMismatch}
              >
                {submitting ? "Sending…" : "Send brief"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full sm:h-9 sm:w-auto"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Badge
                variant="secondary"
                className="self-start text-[10px] sm:ml-auto sm:self-center"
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
