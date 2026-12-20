"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AVAILABILITY_STEP, EMPTY_DRAFT, loadDraft, normalizedPresence, onboardingRule, saveDraft,
  type OnboardingDraft, type OnboardingSnapshot,
} from "@/lib/onboarding";

function needsBasics(draft: OnboardingDraft) {
  if (!onboardingRule(draft)) return 0;
  if (!draft.name.trim()) return 1;
  if (!normalizedPresence(draft.presence)) return 2;
  return 3;
}

async function request(body?: object) {
  const response = await fetch(body ? "/api/onboarding" : "/api/onboarding?optional=1", body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  } : { cache: "no-store" });
  if (response.status === 204 || response.status === 401) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Couldn’t save your signup. Try again.");
  return data as OnboardingSnapshot;
}

export function useOnboardingDraft(resume: boolean, uploading: boolean) {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [snapshot, setSnapshot] = useState<OnboardingSnapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const owner = useRef<string | undefined>(undefined);
  const version = useRef<number | undefined>(undefined);
  const acknowledged = useRef("");
  const latest = useRef(draft);
  latest.current = draft;

  const adopt = useCallback((remote: OnboardingSnapshot | null, afterCheck = false, fresh = false) => {
    const local = loadDraft();
    const current = fresh ? EMPTY_DRAFT : afterCheck ? latest.current : local.draft;
    let next = current;
    if (remote) {
      const localPending = local.owner === remote.id && local.version === remote.version && local.dirty;
      if (remote.draft && (!localPending || remote.listingId)) next = remote.draft;
      else if (local.owner && local.owner !== remote.id) next = EMPTY_DRAFT;
      if (!remote.listingId && next.submitted && next.busyDates === undefined) {
        next = { ...next, submitted: false, step: AVAILABILITY_STEP };
      }
      if (!remote.listingId && (afterCheck || next.step === 3)) {
        const beforePhone = needsBasics(next);
        next = { ...next, step: beforePhone < 3 ? beforePhone : Math.max(4, next.step) };
      }
      owner.current = remote.id;
      version.current = remote.version;
    } else {
      owner.current = local.owner;
      version.current = local.version;
      if (resume || current.step > 3) next = { ...current, step: 3 };
    }
    acknowledged.current = remote?.draft ? JSON.stringify(remote.draft) : "";
    setSnapshot(remote);
    setDraft(next);
    setReady(true);
  }, [resume]);

  useEffect(() => {
    let active = true;
    request().then((data) => { if (active) adopt(data); }).catch((err: Error) => {
      if (active) {
        adopt(null);
        setError(err.message);
      }
    });
    return () => { active = false; };
  }, [adopt]);

  const verify = useCallback(async (newListing = false) => {
    const data = await request({ action: newListing ? "start_new" : "resume" });
    if (!data) throw new Error("Verify your WhatsApp number again.");
    setError("");
    adopt(data, true, newListing && Boolean(snapshot?.listingId));
  }, [adopt, snapshot?.listingId]);

  const patch = useCallback((update: Partial<OnboardingDraft> | ((previous: OnboardingDraft) => OnboardingDraft)) => {
    setDraft((previous) => typeof update === "function" ? update(previous) : { ...previous, ...update });
  }, []);

  useEffect(() => {
    if (!ready || snapshot?.listingId) return;
    const value = JSON.stringify(draft);
    const dirty = value !== acknowledged.current;
    saveDraft({ draft, owner: owner.current, version: version.current, dirty });
    if (!snapshot || !dirty || saving || uploading || error) return;
    const previousStep = snapshot.draft?.step;
    const timer = window.setTimeout(async () => {
      setSaving(true);
      try {
        const update = await request({ id: snapshot.id, version: snapshot.version, draft });
        if (!update) {
          setSnapshot(null);
          patch({ step: 3 });
          return;
        }
        acknowledged.current = JSON.stringify(update.draft);
        version.current = update.version;
        setSnapshot(update);
        if (update.draft && (update.listingId || JSON.stringify(latest.current) === value)) {
          setDraft(update.draft);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn’t save. Try again.");
      } finally {
        setSaving(false);
      }
    }, previousStep === draft.step ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [draft, error, patch, ready, retry, saving, snapshot, uploading]);

  const retrySave = useCallback(async () => {
    if (error === "Your signup changed on another device." || !snapshot) {
      try {
        adopt(await request());
      } catch {
        return;
      }
    }
    setError("");
    setRetry((value) => value + 1);
  }, [adopt, error, snapshot]);

  return { draft, patch, snapshot, ready, saving, error, retrySave, verify };
}
