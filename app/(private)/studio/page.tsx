"use client";

import { FEATURE_FLAGS } from "@/lib/plans";
import { DEMO_DATA } from "@/lib/demo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Cloud,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListingStatusBadge } from "@/components/portfolio/listing-status-badge";
import { QualityChecklist } from "@/components/portfolio/quality-checklist";
import { ReferralPanel } from "@/components/referrals/referral-panel";
import { ProfileShareCard } from "@/components/share/profile-share-card";
import { ImageUploadField } from "@/components/studio/image-upload-field";
import { StudioStepper } from "@/components/studio/studio-stepper";
import { FinishLater } from "@/components/studio/finish-later";
import { AvailabilityCheck } from "@/components/studio/availability-check";
import { clearDraft, type OnboardingSnapshot } from "@/lib/onboarding";
import {
  loadCreatorListing,
  saveCreatorListing,
} from "@/lib/creator-listing";
import { EDIT_SPECIALTIES, SHOOT_CATEGORIES } from "@/lib/categories";
import { areasForCities, CITIES } from "@/lib/cities";
import { parseWorkLink } from "@/lib/links";
import {
  formatFromPrice,
  getPriceGuide,
  minimumPackagePrice,
  startsFrom,
  newPricingPackage,
  packagesToRateCardPackages,
  syncCategoryPrices,
  type PackageMode,
  type PricingPackage,
} from "@/lib/pricing";
import { createRateCard } from "@/lib/rate-cards";
import { ListingPlanOptions } from "@/components/discover/listing-plan-options";
import { LAUNCH_FREE, PLAN_COPY, planState, type ListingAccess } from "@/lib/plans";
import { uploadCreatorImage, UPLOAD_SIZE_HINT } from "@/lib/storage";
import {
  STUDIO_STEPS,
  firstIncompleteStep,
  isStepComplete,
  stepIndex,
  validateStudioStep,
  type StudioStepId,
} from "@/lib/studio-steps";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  draftToCreator,
  emptyStudioDraft,
  onboardingToStudio,
  withSyncedPricing,
  type StudioDraft,
} from "@/lib/studio";
import type { PortfolioItem, ServiceMode } from "@/lib/types";
import {
  connectionErrorMessage,
  humanizeSaveError,
} from "@/lib/user-messages";
import { cn } from "@/lib/utils";

const PRESET_WORKS = [
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=800&q=80",
];

const STORAGE_STEP_KEY = "rollr_studio_step";

export default function StudioPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<StudioDraft>(emptyStudioDraft);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const [step, setStep] = useState<StudioStepId>("about");
  const [userId, setUserId] = useState<string | null>(null);
  const [access, setAccess] = useState<ListingAccess>();
  const [listingId, setListingId] = useState<string | null>(null);
  const [signupPending, setSignupPending] = useState(false);
  const [demoStudio, setDemoStudio] = useState<string | null>(null);
  const [workUrl, setWorkUrl] = useState("");
  const [workRole, setWorkRole] = useState<"shoot" | "edit" | "both">("shoot");
  const [uploadingWorks, setUploadingWorks] = useState(false);
  const [workUploadProgress, setWorkUploadProgress] = useState(0);
  const [uploadWorkError, setUploadWorkError] = useState<string | null>(null);
  const [publishingRateCard, setPublishingRateCard] = useState(false);
  const [rateCardMsg, setRateCardMsg] = useState<string | null>(null);
  const workFileRef = useRef<HTMLInputElement>(null);
  const stepTopRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const response = DEMO_DATA && await fetch("/api/onboarding", { cache: "no-store" }).catch(() => null);
      const signup: OnboardingSnapshot | null = response && response.ok ? await response.json() : null;
      if (signup?.draft) {
        let initial = {
          ...onboardingToStudio(signup.draft),
          listing_status: signup.published ? "published" as const : "draft" as const,
          availability_confirmed_at: signup.availabilityConfirmedAt,
        };
        try {
          const saved = localStorage.getItem(`rollr.studio.demo.${signup.id}`);
          if (saved && signup.published) initial = JSON.parse(saved);
        } catch { /* Device storage is optional. */ }
        setDraft(initial);
          setAccess({ listing_status: initial.listing_status, sub_status: "inactive", trial_ends_at: signup.trialEndsAt });
        setDemoStudio(signup.id);
        setSignupPending(!signup.listingId);
        if (signup.listingId) clearDraft();
      } else if (DEMO_DATA) {
        setSignupPending(true);
      } else {
        setError(connectionErrorMessage());
      }
      setLoading(false);
      setMounted(true);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent("/studio")}`);
      return;
    }

    setUserId(user.id);
    const result = await loadCreatorListing(supabase, user.id);
    if (result.error) {
      setError(humanizeSaveError(result.error));
    }
    let initial = result.draft;
    if (result.listingId && initial.portfolio_rule_id) clearDraft();
    if (!result.listingId && !result.error) {
      const response = await fetch("/api/onboarding", { cache: "no-store" }).catch(() => null);
      if (response?.ok) {
        const signup: OnboardingSnapshot = await response.json();
        if (signup.id === user.id) {
          setSignupPending(true);
          if (signup.draft) initial = onboardingToStudio(signup.draft);
        }
      }
    }
    setDraft(initial);
    setWorkRole(initial.portfolio_rule_id === "edit" ? "edit" : "shoot");
    setListingId(result.listingId);
    setAccess(result.access);

    // Resume last step, or jump to first incomplete
    try {
      const saved = sessionStorage.getItem(STORAGE_STEP_KEY) as StudioStepId | null;
      if (saved && STUDIO_STEPS.some((s) => s.id === saved)) {
        setStep(saved);
      } else {
        setStep(firstIncompleteStep(initial));
      }
    } catch {
      setStep(firstIncompleteStep(initial));
    }

    setLoading(false);
    setMounted(true);
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!mounted) return;
    try {
      sessionStorage.setItem(STORAGE_STEP_KEY, step);
    } catch {
      /* ignore */
    }
  }, [mounted, step]);

  const creator = useMemo(() => draftToCreator(draft), [draft]);
  const currentMeta = STUDIO_STEPS.find((s) => s.id === step)!;
  const currentIdx = stepIndex(step);
  const isLast = currentIdx === STUDIO_STEPS.length - 1;
  const isFirst = currentIdx === 0;

  const completedCount = useMemo(
    () =>
      STUDIO_STEPS.filter(
        (s) => s.id !== "review" && isStepComplete(s.id, draft)
      ).length,
    [draft]
  );
  const requiredSteps = STUDIO_STEPS.length - 1; // review is optional completeness

  function updateLocal(partial: Partial<StudioDraft>) {
    setDraft((d) => ({ ...d, ...partial, updated_at: new Date().toISOString() }));
    setStatusMsg(null);
    setStepErrors([]);
  }

  function goToStep(id: StudioStepId) {
    setStepErrors([]);
    setStep(id);
    setStatusMsg(null);
    requestAnimationFrame(() => {
      stepTopRef.current?.scrollIntoView({ block: "start" });
    });
  }

  function tryNext() {
    const errs = validateStudioStep(step, draft);
    if (errs.length > 0) {
      setStepErrors(errs);
      return;
    }
    setStepErrors([]);
    if (!isLast) {
      goToStep(STUDIO_STEPS[currentIdx + 1].id);
    }
  }

  function goBack() {
    if (!isFirst) {
      goToStep(STUDIO_STEPS[currentIdx - 1].id);
    }
  }

  function jumpToFirstIssue() {
    const id = firstIncompleteStep(draft);
    goToStep(id);
    const errs = validateStudioStep(id, draft);
    setStepErrors(errs);
  }

  function toggleMode(mode: ServiceMode) {
    setDraft((d) => {
      const has = d.service_modes.includes(mode);
      let service_modes = has
        ? d.service_modes.filter((m) => m !== mode)
        : [...d.service_modes, mode];
      if (service_modes.length === 0) service_modes = ["shoot"];
      return { ...d, service_modes, updated_at: new Date().toISOString() };
    });
    setStepErrors([]);
  }

  function toggleRegion(loc: string) {
    setDraft((d) => {
      const sub_regions = d.sub_regions.includes(loc)
        ? d.sub_regions.filter((r) => r !== loc)
        : [...d.sub_regions, loc];
      return {
        ...d,
        sub_regions: sub_regions.length ? sub_regions : [loc],
        updated_at: new Date().toISOString(),
      };
    });
    setStepErrors([]);
  }

  function toggleCategory(cat: string) {
    setDraft((d) => {
      const categories = d.categories.includes(cat)
        ? d.categories.filter((c) => c !== cat)
        : [...d.categories, cat];
      const nextCats = categories.length ? categories : [cat];
      // Keep packages as-is; only touch category list (filters)
      const category_prices = syncCategoryPrices(
        nextCats,
        d.category_prices || {},
        "shoot"
      );
      const synced = withSyncedPricing({
        ...d,
        categories: nextCats,
        category_prices,
      });
      return {
        ...d,
        categories: nextCats,
        ...synced,
        updated_at: new Date().toISOString(),
      };
    });
    setStepErrors([]);
  }

  function updatePackage(id: string, patch: Partial<PricingPackage>) {
    setDraft((d) => {
      const pricing_packages = (d.pricing_packages || []).map((p) =>
        p.id === id ? { ...p, ...patch } : p
      );
      const synced = withSyncedPricing({ ...d, pricing_packages });
      return {
        ...d,
        ...synced,
        updated_at: new Date().toISOString(),
      };
    });
    setStepErrors([]);
  }

  function defaultPackageMode(d: StudioDraft): PackageMode {
    const shoot = d.service_modes.includes("shoot");
    const edit = d.service_modes.includes("edit");
    if (edit && !shoot) return "edit";
    if (shoot && edit) return "shoot";
    return "shoot";
  }

  function addPackage(seed?: Partial<PricingPackage>) {
    setDraft((d) => {
      const mode = seed?.mode || defaultPackageMode(d);
      const guideMode = mode === "edit" ? "edit" : "shoot";
      const guide = seed?.category
        ? getPriceGuide(seed.category, guideMode)
        : getPriceGuide(mode === "edit" ? "Reels / vertical" : "Custom", guideMode);
      const pricing_packages = [
        ...(d.pricing_packages || []),
        newPricingPackage({
          name: seed?.name || (mode === "edit" ? "Edit package" : "New package"),
          description: seed?.description || "",
          price: seed?.price ?? guide.suggested,
          unit: seed?.unit || guide.unit,
          category: seed?.category,
          mode,
          scope: "service",
        }),
      ];
      const synced = withSyncedPricing({ ...d, pricing_packages });
      return {
        ...d,
        ...synced,
        updated_at: new Date().toISOString(),
      };
    });
    setStepErrors([]);
  }

  function removePackage(id: string) {
    setDraft((d) => {
      const pricing_packages = (d.pricing_packages || []).filter(
        (p) => p.id !== id
      );
      const synced = withSyncedPricing({ ...d, pricing_packages });
      return {
        ...d,
        ...synced,
        updated_at: new Date().toISOString(),
      };
    });
    setStepErrors([]);
  }

  function addPackageForCategory(cat: string) {
    const guide = getPriceGuide(cat, "shoot");
    addPackage({
      name: `${cat} package`,
      price: guide.suggested,
      unit: guide.unit,
      category: cat,
      mode: "shoot",
    });
  }

  function addEditPackagePreset(label: string) {
    const guide = getPriceGuide(label, "edit");
    addPackage({
      name: label,
      price: guide.suggested,
      unit: guide.unit,
      category: label,
      mode: "edit",
    });
  }

  async function publishPackagesAsRateCard() {
    if (!userId || publishingRateCard) return;
    const named = (draft.pricing_packages || []).filter((p) => p.name.trim());
    if (named.length === 0) {
      setRateCardMsg("Add named packages first.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setPublishingRateCard(true);
    setRateCardMsg(null);
    // Save listing first so packages persist
    const saved = await saveCreatorListing(supabase, userId, draft);
    if (!saved.ok) {
      setPublishingRateCard(false);
      setRateCardMsg(saved.error || "Couldn’t save listing.");
      return;
    }
    if (saved.draft) setDraft(saved.draft);
    const result = await createRateCard(supabase, userId, {
      title: "Rate card",
      creator_name: draft.full_name || "Freelancer",
      creator_tagline: draft.tagline || undefined,
      packages: packagesToRateCardPackages(named),
      notes:
        draft.pricing_notes?.trim() ||
        "Prices are estimates. Ask for a final quote and pay the freelancer directly.",
      status: "active",
    });
    setPublishingRateCard(false);
    if (result.error || !result.card) {
      setRateCardMsg(result.error || "Couldn’t create rate card.");
      return;
    }
    setRateCardMsg("Rate card published — open to share.");
    router.push(`/rate-cards/${result.card.id}`);
  }

  /** Parse price field without sticky leading zeros. */
  function onPackagePriceChange(id: string, raw: string) {
    const digits = raw.replace(/\D/g, "");
    if (digits === "") {
      updatePackage(id, { price: 0 });
      return;
    }
    const normalized = digits.replace(/^0+/, "") || "0";
    updatePackage(id, { price: Number(normalized) });
  }

  function packagePriceDisplay(price: number): string {
    if (!price || price <= 0) return "";
    return String(price);
  }

  function addWork() {
    if (!workUrl.trim()) return;
    const video = draft.portfolio_rule_id === "video" || draft.portfolio_rule_id === "edit";
    const url = video ? parseWorkLink(workUrl) : workUrl.trim();
    if (!url) {
      setUploadWorkError("Enter a video link clients can open.");
      return;
    }
    setUploadWorkError(null);
    const item: PortfolioItem = {
      id: `w_${Date.now()}`,
      url: video ? "" : url,
      media_type: video ? "video" : "image",
      video_url: video ? url : undefined,
      role: workRole,
      is_featured: draft.works.filter((w) => w.is_featured).length < 3,
      sort_order: draft.works.length,
      title: workRole === "edit" ? "Edit sample" : "Shoot sample",
      category: draft.categories[0],
    };
    updateLocal({ works: [...draft.works, item] });
  }

  async function uploadWorks(files: FileList | null) {
    if (!files?.length || !userId) return;
    setUploadWorkError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setUploadWorkError(connectionErrorMessage());
      return;
    }
    setWorkUploadProgress(0);
    setUploadingWorks(true);
    const all = Array.from(files);
    const truncated = all.length > 12;
    const batch = all.slice(0, 12);
    const next: PortfolioItem[] = [...draft.works];
    let featuredCount = next.filter((w) => w.is_featured).length;
    let ok = 0;
    let lastErr: string | null = null;
    for (let index = 0; index < batch.length; index++) {
      const file = batch[index];
      setWorkUploadProgress(index / batch.length);
      const result = await uploadCreatorImage(file, "work", {
        onProgress: (fraction) => setWorkUploadProgress((index + fraction) / batch.length),
      });
      if (result.error || !result.url) {
        lastErr = result.error || "Upload failed";
        continue;
      }
      ok += 1;
      next.push({
        id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        url: result.url,
        media_type: "image",
        role: workRole,
        is_featured: featuredCount < 3,
        sort_order: next.length,
        title: file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Work",
        category: draft.categories[0],
      });
      if (featuredCount < 3) featuredCount += 1;
    }
    updateLocal({ works: next });
    setUploadingWorks(false);

    if (ok === 0) {
      setUploadWorkError(lastErr || "Couldn’t upload images. Try again.");
      return;
    }
    if (lastErr) {
      setUploadWorkError(
        `Uploaded ${ok} of ${batch.length}. ${lastErr}${
          truncated ? " (only first 12 files taken)" : ""
        }`
      );
      return;
    }
    setUploadWorkError(null);
    if (truncated) {
      setStatusMsg("Uploaded 12 images (max per batch). Add more if you need.");
    }
  }

  function removeWork(id: string) {
    updateLocal({ works: draft.works.filter((w) => w.id !== id) });
  }

  function toggleFeatured(id: string) {
    updateLocal({
      works: draft.works.map((w) =>
        w.id === id ? { ...w, is_featured: !w.is_featured } : w
      ),
    });
  }

  async function persist(opts?: { submitForReview?: boolean }) {
    if (demoStudio) {
      saveDemo(draft);
      return;
    }
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(connectionErrorMessage());
      return;
    }

    if (opts?.submitForReview) {
      const incomplete = firstIncompleteStep(draft);
      if (incomplete !== "review") {
        goToStep(incomplete);
        setStepErrors(validateStudioStep(incomplete, draft));
        setError(
          "Finish the highlighted step before submitting for review."
        );
        return;
      }
    }

    setSaving(true);
    setError(null);
    setStatusMsg(null);

    const result = await saveCreatorListing(supabase, userId, draft, opts);
    setSaving(false);

    if (!result.ok) {
      setError(humanizeSaveError(result.error || "Save failed"));
      return;
    }

    if (result.draft) setDraft(result.draft);
    if (result.listingId) setListingId(result.listingId);
    setStatusMsg(
      opts?.submitForReview
        ? result.draft?.listing_status === "published"
          ? "Listing updated."
          : result.draft?.listing_status === "pending_review"
            ? "Sent for review. Your profile will go live once ROLLR approves your work."
            : "Saved as draft — finish remaining steps, then submit again."
        : "Listing saved."
    );
  }

  function saveDemo(next: StudioDraft) {
    try {
      localStorage.setItem(`rollr.studio.demo.${demoStudio}`, JSON.stringify(next));
      setDraft(next);
      setStatusMsg("Listing saved on this device.");
      setError(null);
      return true;
    } catch {
      setError("Couldn’t save on this device.");
      return false;
    }
  }

  async function saveNudge(patch: Partial<StudioDraft>) {
    if (saving) return false;
    const next = { ...draft, ...patch };
    if (demoStudio) return saveDemo(next);
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !userId || !listingId) return false;
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const result = await saveCreatorListing(supabase, userId, next);
      if (!result.ok || !result.draft) throw new Error(result.error);
      setDraft(result.draft);
      setStatusMsg("Changes saved.");
      return true;
    } catch {
      setError("Couldn’t save your changes. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveAvailability(days?: string[]) {
    if (demoStudio) {
      return saveDemo({
        ...draft,
        busy_dates: days ?? draft.busy_dates,
        availability_confirmed_at: new Date().toISOString(),
      }) ? "saved" : "error";
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !listingId || !userId) return "error";
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc("confirm_creator_availability", {
        p_listing_id: listingId,
        p_confirmed_at: draft.availability_confirmed_at ?? null,
        p_days: days ?? null,
      });
      if (error) return "error";
      if (!data) {
        const latest = await loadCreatorListing(supabase, userId);
        if (latest.error || latest.listingId !== listingId) return "error";
        setDraft((previous) => ({
          ...previous,
          busy_dates: latest.draft.busy_dates,
          availability_confirmed_at: latest.draft.availability_confirmed_at,
        }));
        return "changed";
      }
      setDraft((previous) => ({
        ...previous,
        busy_dates: days ?? previous.busy_dates,
        availability_confirmed_at: data,
      }));
      return "saved";
    } catch {
      return "error";
    } finally {
      setSaving(false);
    }
  }

  if (!mounted || loading) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-16 text-base text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading your listing…
      </div>
    );
  }

  if (signupPending) {
    return (
      <div className="mx-auto max-w-lg space-y-4 px-5 py-12">
        <h1 className="editorial-title">Finish your signup</h1>
        {draft.full_name && <p className="text-paper-dim">{draft.full_name} · {draft.cities?.join(", ")}</p>}
        <Button asChild className="min-h-12"><Link href="/start?resume=1">Continue signup</Link></Button>
      </div>
    );
  }

  const trial = access && planState({ ...access, listing_status: draft.listing_status });

  return (
    <div className="workspace">
      <div className="editorial-shell space-y-8 pb-20 pt-10 lg:pt-16">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
          <div className="min-w-0 space-y-2">
            <p className="editorial-meta font-medium uppercase tracking-[0.14em] text-paper-dim">
              Portfolio
            </p>
            <h1 className="editorial-title">
              Build your listing
            </h1>
            <p className="max-w-xl text-base text-paper-dim">
              Step {currentMeta.number} of {STUDIO_STEPS.length} ·{" "}
              {completedCount}/{requiredSteps} complete
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ListingStatusBadge status={draft.listing_status} />
            <Button asChild variant="outline" size="sm">
              <Link href="/list">Pricing</Link>
            </Button>
          </div>
        </div>

        {draft.listing_status === "published" && (
          <>
            <AvailabilityCheck busyDates={draft.busy_dates ?? []} confirmedAt={draft.availability_confirmed_at}
              saving={saving} onSave={saveAvailability} />
            <FinishLater draft={draft} onStep={goToStep} onSave={saveNudge} />
          </>
        )}

        {LAUNCH_FREE && draft.listing_status === "published" && (
          <div className="space-y-2 border border-line px-4 py-3 text-base text-paper">
            <p>{PLAN_COPY.listing}</p>
            {listingId && trial?.kind === "due" && <p>New enquiries are currently paused for this profile.</p>}
          </div>
        )}
        {!LAUNCH_FREE && trial?.kind === "free" && (
          <p className="border border-line px-4 py-3 text-base text-paper">
            <span className="font-mono">{trial.daysLeft}</span>{" "}
            {trial.daysLeft === 1 ? "day" : "days"} left of your free trial. Then{" "}
            <span className="font-mono">{PLAN_COPY.prices}</span>.
          </p>
        )}
        {!LAUNCH_FREE && trial?.kind === "grace" && (
          <p className="border border-line px-4 py-3 text-base text-paper">
            {trial.after === "paid" ? "Your paid membership has ended." : "Your free trial has ended."}{" "}
            You&apos;re still listed for <span className="font-mono">{trial.daysLeft}</span> more{" "}
            {trial.daysLeft === 1 ? "day" : "days"}.
          </p>
        )}
        {!LAUNCH_FREE && trial?.kind === "due" && (
          <div className="space-y-2 border border-line px-4 py-3 text-base text-paper">
            <p>Your listing is hidden. Renew your membership to show it again.</p>
            <ListingPlanOptions />
            <p className="text-sm text-paper-dim">{PLAN_COPY.onlinePayment}</p>
          </div>
        )}

        <div className="h-1 overflow-hidden rounded-full bg-card">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500 ease-out-expo"
            style={{
              width: `${Math.round((completedCount / requiredSteps) * 100)}%`,
            }}
          />
        </div>

        {/* Stepper */}
        <div ref={stepTopRef} className="scroll-mt-20">
          <StudioStepper current={step} draft={draft} onSelect={goToStep} />
        </div>

        {error && (
          <p
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-base text-destructive"
            role="alert"
          >
            {error}
          </p>
        )}
        {statusMsg && (
          <p className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-base text-foreground">
            {statusMsg}
          </p>
        )}

        <div className="grid min-w-0 gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Active step */}
          <div className="min-w-0 space-y-4">
            <Card className="overflow-hidden">
              <CardHeader className="space-y-1">
                <p className="editorial-meta font-medium uppercase tracking-[0.14em] text-paper-dim">
                  Step {currentMeta.number}
                </p>
                <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">
                  {currentMeta.title}
                </CardTitle>
                <p className="text-base text-paper-dim">
                  {currentMeta.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* ── Step content ─────────────────────────── */}
                {step === "about" && (
                  <div className="grid gap-3">
                    <div className="space-y-1.5">
                      <label className="text-base text-muted-foreground">
                        Name / studio
                      </label>
                      <Input
                        value={draft.full_name}
                        onChange={(e) =>
                          updateLocal({ full_name: e.target.value })
                        }
                        placeholder="Your name / studio"
                        className="bg-background/50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-base text-muted-foreground">
                        Tagline
                      </label>
                      <Input
                        value={draft.tagline}
                        onChange={(e) =>
                          updateLocal({ tagline: e.target.value })
                        }
                        placeholder="e.g. Wedding films · Bandra"
                        className="bg-background/50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-base text-muted-foreground">
                          Bio
                        </label>
                        <span
                          className={cn(
                            "text-base font-mono tabular-nums",
                            draft.bio.trim().length >= 40
                              ? "text-primary"
                              : "text-muted-foreground"
                          )}
                        >
                          {draft.bio.trim().length}/40 min
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        value={draft.bio}
                        onChange={(e) => updateLocal({ bio: e.target.value })}
                        placeholder="Tell clients what you shoot/edit (40+ characters)"
                        className="flex w-full rounded-md border border-input bg-background/50 px-3 py-2 text-base"
                      />
                    </div>
                  </div>
                )}

                {step === "photos" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {userId ? (
                      <>
                        <ImageUploadField
                          label="Profile photo"
                          kind="avatar"
                          value={draft.avatar_url}
                          onChange={(url) => updateLocal({ avatar_url: url })}
                          aspectClass="aspect-square"
                        />
                        <ImageUploadField
                          label="Cover image"
                          kind="cover"
                          value={draft.cover_url}
                          onChange={(url) => updateLocal({ cover_url: url })}
                          aspectClass="aspect-[16/10]"
                        />
                      </>
                    ) : (
                      <p className="text-base text-muted-foreground sm:col-span-2">
                        Sign in to upload photos.
                      </p>
                    )}
                  </div>
                )}

                {step === "services" && (
                  <div className="space-y-5">
                    <div>
                      <p className="mb-2 text-base text-muted-foreground">
                        I offer
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(["shoot", "edit"] as ServiceMode[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => toggleMode(m)}
                            className={cn(
                              "min-h-11 rounded-full border px-3 text-base font-medium",
                              draft.service_modes.includes(m)
                                ? "border-primary/50 bg-primary text-primary-foreground"
                                : "border-line bg-transparent text-paper-dim"
                            )}
                          >
                            {m === "shoot"
                              ? "Photographer / video"
                              : "Editor / post"}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-base text-muted-foreground">Areas</p>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(new Set([
                          ...areasForCities(draft.cities ?? [CITIES[0].name]),
                          ...draft.sub_regions,
                        ])).map((loc) => (
                          <button
                            key={loc}
                            type="button"
                            onClick={() => toggleRegion(loc)}
                            className={cn(
                              "min-h-11 rounded-full px-3 text-base font-medium",
                              draft.sub_regions.includes(loc)
                                ? "bg-primary text-primary-foreground"
                                : "bg-card text-paper-dim"
                            )}
                          >
                            {loc}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-base text-muted-foreground">
                        Categories
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SHOOT_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => toggleCategory(cat)}
                            className={cn(
                              "min-h-11 rounded-full px-3 text-base font-medium",
                              draft.categories.includes(cat)
                                ? "bg-primary text-primary-foreground"
                                : "bg-card text-paper-dim"
                            )}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === "pricing" && (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <p className="text-base text-muted-foreground">
                        Add{" "}
                        <strong className="text-foreground">
                          named packages
                        </strong>{" "}
                        — full day, half day, reels, custom offers — not just
                        one number per category. Clients see package list +{" "}
                        <strong className="text-foreground">From ₹…</strong> on
                        your card.
                      </p>
                      <p className="text-base text-muted-foreground">
                        Categories (Services step) are for{" "}
                        <em>filters</em>. Packages are what you actually sell.
                      </p>
                    </div>

                    {(draft.pricing_packages || []).length === 0 && (
                      <p className="rounded-lg border border-dashed border-border px-3 py-4 text-base text-muted-foreground">
                        No packages yet. Add a custom one or quick-add from a
                        category below.
                      </p>
                    )}

                    <ul className="space-y-3">
                      {(draft.pricing_packages || []).map((pkg, idx) => (
                        <li
                          key={pkg.id}
                          className="space-y-3 border-y border-line bg-background/40 p-3 sm:p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="editorial-meta font-medium uppercase tracking-wide text-muted-foreground">
                              Package {idx + 1}
                            </p>
                            <button
                              type="button"
                              onClick={() => removePackage(pkg.id)}
                              className="rounded-md p-1 text-muted-foreground hover:bg-card hover:text-destructive"
                              aria-label="Remove package"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-[1fr_110px]">
                            <div className="space-y-1">
                              <label className="text-base text-muted-foreground">
                                Name
                              </label>
                              <Input
                                value={pkg.name}
                                onChange={(e) =>
                                  updatePackage(pkg.id, {
                                    name: e.target.value,
                                  })
                                }
                                placeholder="e.g. Wedding full day · 2 cams"
                                className="bg-background/50"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-base text-muted-foreground">
                                Price ₹
                              </label>
                              <Input
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                placeholder="On request"
                                value={packagePriceDisplay(pkg.price)}
                                onChange={(e) =>
                                  onPackagePriceChange(pkg.id, e.target.value)
                                }
                                className="bg-background/50 font-mono tabular-nums"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-base text-muted-foreground">
                              What’s included (optional)
                            </label>
                            <textarea
                              rows={2}
                              value={pkg.description || ""}
                              onChange={(e) =>
                                updatePackage(pkg.id, {
                                  description: e.target.value,
                                })
                              }
                              placeholder="Hours, photos or videos included, team size…"
                              className="w-full rounded-md border border-input bg-background/50 px-3 py-2 text-base"
                            />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div className="space-y-1">
                              <label className="text-base text-muted-foreground">
                                Type
                              </label>
                              <select
                                value={pkg.mode || "shoot"}
                                onChange={(e) =>
                                  updatePackage(pkg.id, {
                                    mode: e.target.value as PackageMode,
                                  })
                                }
                                className="flex min-h-11 w-full rounded-md border border-input bg-background/50 px-3 text-base"
                              >
                                <option value="shoot">Shoot / coverage</option>
                                <option value="edit">Edit / post</option>
                                <option value="both">Shoot + edit</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-base text-muted-foreground">
                                Unit label
                              </label>
                              <Input
                                value={pkg.unit || ""}
                                onChange={(e) =>
                                  updatePackage(pkg.id, {
                                    unit: e.target.value,
                                  })
                                }
                                placeholder="Full day · Per reel"
                                className="bg-background/50"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-base text-muted-foreground">
                                Category
                              </label>
                              <select
                                value={pkg.category || ""}
                                onChange={(e) =>
                                  updatePackage(pkg.id, {
                                    category: e.target.value || undefined,
                                  })
                                }
                                className="flex min-h-11 w-full rounded-md border border-input bg-background/50 px-3 text-base"
                              >
                                <option value="">Choose a category</option>
                                {(pkg.mode === "edit" ? EDIT_SPECIALTIES : draft.categories.filter((category) =>
                                  SHOOT_CATEGORIES.some((item) => item === category))).map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <label className="grid gap-1 text-base text-paper-dim">
                              What’s included
                              <select value={pkg.scope ?? "service"} onChange={(event) => updatePackage(pkg.id, {
                                scope: event.target.value === "add_on" ? "add_on" : "service",
                              })} className="min-h-11 rounded-sm border border-line bg-ink px-2 text-paper">
                                <option value="service">Complete package</option>
                                <option value="add_on">Add-on</option>
                              </select>
                            </label>
                            {pkg.mode !== "edit" && (draft.shoot_media?.length ?? 0) > 1 && (
                              <label className="grid gap-1 text-base text-paper-dim">
                                Coverage
                                <select value={pkg.medium ?? ""} onChange={(event) => {
                                  const value = event.target.value;
                                  updatePackage(pkg.id, { medium: value === "photo" || value === "video" || value === "both" ? value : undefined });
                                }} className="min-h-11 rounded-sm border border-line bg-ink px-2 text-paper">
                                  <option value="">Choose coverage</option>
                                  <option value="photo">Photography</option>
                                  <option value="video">Videography</option>
                                  <option value="both">Photography and videography</option>
                                </select>
                              </label>
                            )}
                            {pkg.category && pkg.scope !== "add_on" && minimumPackagePrice(pkg.category, pkg.mode ?? "shoot") > 0 && (
                              <p className="text-base text-paper-dim">
                                Minimum starting price <span className="font-mono">₹{minimumPackagePrice(pkg.category, pkg.mode ?? "shoot").toLocaleString("en-IN")}</span>
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => addPackage()}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add package
                      </Button>
                      {draft.service_modes.includes("edit") && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            addPackage({
                              mode: "edit",
                              name: "Edit package",
                            })
                          }
                        >
                          + Edit package
                        </Button>
                      )}
                    </div>

                    {draft.categories.length > 0 &&
                      draft.service_modes.includes("shoot") && (
                        <div className="space-y-2">
                          <p className="editorial-meta font-medium uppercase tracking-wide text-muted-foreground">
                            Quick-add shoot packages
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {draft.categories.map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => addPackageForCategory(cat)}
                                className="rounded-full border border-border bg-card min-h-11 px-3 text-base font-medium text-paper-dim hover:border-primary/40 hover:text-primary"
                              >
                                + {cat}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                    {draft.service_modes.includes("edit") && (
                      <div className="space-y-2">
                        <p className="editorial-meta font-medium uppercase tracking-wide text-muted-foreground">
                          Quick-add edit packages
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            "Wedding film",
                            "Reels / vertical",
                            "Colour grade",
                            "Same-day teaser",
                          ].map((label) => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => addEditPackagePreset(label)}
                              className="rounded-full border border-border bg-card min-h-11 px-3 text-base font-medium text-paper-dim hover:border-primary/40 hover:text-primary"
                            >
                              + {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-border pt-4">
                      <label className="text-base font-medium text-muted-foreground">
                        Pricing notes (optional)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.pricing_notes || ""}
                        onChange={(e) =>
                          updateLocal({ pricing_notes: e.target.value })
                        }
                        placeholder="e.g. 30% deposit · Travel outside Mumbai costs extra · Ask for a final quote"
                        className="w-full rounded-md border border-input bg-background/50 px-3 py-2 text-base"
                      />
                      <p className="text-base text-muted-foreground">
                        Shown on your public profile under packages.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          publishingRateCard ||
                          (draft.pricing_packages || []).filter((p) =>
                            p.name.trim()
                          ).length === 0
                        }
                        onClick={() => void publishPackagesAsRateCard()}
                      >
                        {publishingRateCard ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : null}
                        Publish as public rate card
                      </Button>
                      <p className="text-base text-muted-foreground">
                        Shareable link for Insta / clients (saves listing first).
                      </p>
                    </div>
                    {rateCardMsg && (
                      <p className="text-base text-primary">{rateCardMsg}</p>
                    )}

                    <p className="text-base text-muted-foreground">
                      Directory card shows{" "}
                      <span className="font-medium text-foreground">
                        {formatFromPrice(
                          startsFrom(draft.pricing_packages, draft.service_modes.includes("shoot") ? "shoot" : "edit",
                            draft.service_modes.includes("shoot") ? { categories: draft.categories } : undefined)
                        )}
                      </span>{" "}
                      based on complete packages that meet the category minimum.
                    </p>
                  </div>
                )}

                {step === "portfolio" && (
                  <div className="space-y-4">
                    <p className="text-base text-muted-foreground">
                      {!draft.portfolio_rule_id && "Min 3 pieces · feature your best 3. "}
                      {UPLOAD_SIZE_HINT} · up to 12 at once.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                      <select
                        value={workRole}
                        onChange={(e) =>
                          setWorkRole(e.target.value as typeof workRole)
                        }
                        className="min-h-11 w-full rounded-md border border-input bg-background/50 px-2 text-base sm:w-auto"
                      >
                        <option value="shoot">Shoot</option>
                        <option value="edit">Edit</option>
                        <option value="both">Both</option>
                      </select>
                      <input
                        ref={workFileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          void uploadWorks(e.target.files);
                          e.target.value = "";
                        }}
                      />
                      <Button
                        type="button"
                        className="w-full font-semibold sm:w-auto"
                        disabled={uploadingWorks || !userId}
                        onClick={() => workFileRef.current?.click()}
                      >
                        {uploadingWorks ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        {uploadingWorks ? (workUploadProgress === 1 ? "Processing…" :
                          <>Uploading <span className="font-mono">{Math.floor(workUploadProgress * 100)}%</span></>) : "Upload images"}
                      </Button>
                    </div>
                    {(!draft.portfolio_rule_id || ["edit", "video"].includes(draft.portfolio_rule_id)) && <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        value={workUrl}
                        onChange={(e) => setWorkUrl(e.target.value)}
                        placeholder={draft.portfolio_rule_id ? "Paste a clip or reel link" : "Or paste https://… image URL"}
                        className="min-w-0 bg-background/50"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className="shrink-0"
                        onClick={addWork}
                      >
                        Add URL
                      </Button>
                    </div>}
                    {uploadWorkError && (
                      <p
                        className={cn(
                          "text-base leading-snug",
                          uploadWorkError.toLowerCase().includes("uploaded")
                            ? "text-foreground"
                            : "text-destructive"
                        )}
                      >
                        {uploadWorkError}
                      </p>
                    )}
                    {DEMO_DATA && !draft.portfolio_rule_id && <div className="flex flex-wrap gap-1.5">
                      {PRESET_WORKS.map((u, index) => (
                        <button
                          key={u}
                          type="button"
                          aria-label={`Use sample photo ${index + 1}`}
                          onClick={() => setWorkUrl(u)}
                          className="relative h-12 w-12 overflow-hidden rounded-md border border-border"
                        >
                          <Image
                            src={u}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="48px"
                          />
                        </button>
                      ))}
                    </div>}
                    <ul className="space-y-2">
                      {draft.works.length === 0 && (
                        <li className="text-base text-muted-foreground">
                          No pieces yet — add at least 3.
                        </li>
                      )}
                      {draft.works.map((w) => (
                        <li
                          key={w.id}
                          className="flex flex-col gap-2 rounded-lg border border-border p-2 sm:flex-row sm:items-center sm:gap-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-secondary">
                              {w.url && <Image
                                src={w.url}
                                alt=""
                                fill
                                className="object-cover"
                                sizes="48px"
                                unoptimized={w.url.includes("supabase.co")}
                              />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-base font-medium">
                                {w.video_url ? <a href={w.video_url} target="_blank" rel="noreferrer" className="underline">{w.title}</a> : w.title}
                              </p>
                              <p className="text-base text-muted-foreground">
                                {w.role}
                                {w.is_featured ? " · featured" : ""}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="text-base"
                              onClick={() => toggleFeatured(w.id)}
                            >
                              {w.is_featured ? "Unfeature" : "Feature"}
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() => removeWork(w.id)}
                              aria-label="Remove"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {!draft.portfolio_rule_id && <p className="text-base text-muted-foreground">
                      Featured:{" "}
                      {draft.works.filter((w) => w.is_featured).length}/3
                      required
                    </p>}
                  </div>
                )}

                {step === "review" && (
                  <div className="space-y-5">
                    <div className="grid gap-3">
                      <div className="space-y-1.5">
                        <label className="text-base text-muted-foreground">
                          Portfolio URL{" "}
                          <span className="text-muted-foreground/70">
                            (optional)
                          </span>
                        </label>
                        <Input
                          value={draft.links.portfolio_url ?? ""}
                          onChange={(e) =>
                            updateLocal({
                              links: {
                                ...draft.links,
                                portfolio_url: e.target.value,
                              },
                            })
                          }
                          placeholder="https://yoursite.com"
                          className="bg-background/50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-base text-muted-foreground">
                          Instagram URL{" "}
                          <span className="text-muted-foreground/70">
                            (optional)
                          </span>
                        </label>
                        <Input
                          value={draft.links.instagram_url ?? ""}
                          onChange={(e) =>
                            updateLocal({
                              links: {
                                ...draft.links,
                                instagram_url: e.target.value,
                              },
                            })
                          }
                          placeholder="https://instagram.com/you"
                          className="bg-background/50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-base text-muted-foreground">
                          Video sample link{" "}
                          <span className="text-muted-foreground/70">
                            (optional)
                          </span>
                        </label>
                        <Input
                          value={draft.links.showreel_url ?? ""}
                          onChange={(e) =>
                            updateLocal({
                              links: {
                                ...draft.links,
                                showreel_url: e.target.value,
                              },
                            })
                          }
                          placeholder="https://youtube.com/…"
                          className="bg-background/50"
                        />
                      </div>
                    </div>

                    {/* Summary of remaining issues */}
                    {!draft.portfolio_rule_id && <div className="border-y border-line bg-background/40 p-4">
                      <p className="text-base font-semibold">Before you submit</p>
                      <ul className="mt-3 space-y-2">
                        {STUDIO_STEPS.filter((s) => s.id !== "review").map(
                          (s) => {
                            const ok = isStepComplete(s.id, draft);
                            return (
                              <li key={s.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!ok) {
                                      goToStep(s.id);
                                      setStepErrors(
                                        validateStudioStep(s.id, draft)
                                      );
                                    } else {
                                      goToStep(s.id);
                                    }
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-base hover:bg-secondary/60"
                                >
                                  {ok ? (
                                    <Check className="h-4 w-4 shrink-0 text-primary" />
                                  ) : (
                                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-destructive/50 text-base text-destructive">
                                      !
                                    </span>
                                  )}
                                  <span
                                    className={
                                      ok
                                        ? "text-muted-foreground"
                                        : "font-medium text-destructive"
                                    }
                                  >
                                    {s.title}
                                    {!ok && " — needs attention"}
                                  </span>
                                </button>
                              </li>
                            );
                          }
                        )}
                      </ul>
                      {completedCount < requiredSteps && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          onClick={jumpToFirstIssue}
                        >
                          Jump to next issue
                        </Button>
                      )}
                    </div>}
                  </div>
                )}

                {/* Step validation errors */}
                {stepErrors.length > 0 && (
                  <div
                    className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5"
                    role="alert"
                  >
                    <p className="text-base font-semibold text-destructive">
                      Fix these to continue
                    </p>
                    <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-base text-destructive">
                      {stepErrors.map((err) => (
                        <li key={err}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Nav */}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="outline"
                disabled={isFirst}
                onClick={goBack}
                className="w-full sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full sm:w-auto"
                  disabled={saving}
                  onClick={() => void persist()}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Cloud className="h-4 w-4" />
                  )}
                  Save draft
                </Button>
                {!isLast ? (
                  <Button
                    type="button"
                    className="w-full font-semibold sm:w-auto"
                    onClick={tryNext}
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : draft.listing_status !== "published" ? (
                  <Button
                    type="button"
                    className="w-full font-semibold sm:w-auto"
                    disabled={saving}
                    onClick={() => void persist({ submitForReview: true })}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    Submit for review
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            {!draft.portfolio_rule_id && <QualityChecklist
              creator={creator}
              score={creator.quality_score}
            />}

            {draft.handle && draft.listing_status === "published" ? (
              <Button asChild variant="outline" className="min-h-12"><Link href={`/@${draft.handle}`}>View my page</Link></Button>
            ) : listingId && draft.listing_status === "published" && (
              <ProfileShareCard
                listingId={listingId}
                creatorName={draft.full_name || "My ROLLR profile"}
              />
            )}

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Preview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-secondary">
                  {draft.cover_url && <Image
                    src={draft.cover_url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="400px"
                    unoptimized={(draft.cover_url || "").includes(
                      "supabase.co"
                    )}
                  />}
                </div>
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-secondary">
                    {draft.avatar_url && <Image
                      src={draft.avatar_url}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="48px"
                      unoptimized={(draft.avatar_url || "").includes(
                        "supabase.co"
                      )}
                    />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {draft.full_name || "Your name"}
                    </p>
                    <p className="truncate text-base text-muted-foreground">
                      {draft.tagline || "Your tagline"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Badge variant="secondary">{draft.works.length} works</Badge>
                  <Badge variant="outline">
                    Step {currentMeta.number}/{STUDIO_STEPS.length}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {FEATURE_FLAGS.referralCredits && userId && <ReferralPanel userId={userId} />}

            <p className="text-center text-base leading-relaxed text-muted-foreground">
              Save anytime. Submit when all required steps are green — ROLLR
              approves before you appear in the directory.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
