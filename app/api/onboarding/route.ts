import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { phoneDemoEnabled, readVerifiedPhone, verifyOnboardingPhoto } from "@/lib/auth-phone";
import { onboardingPublishIssue } from "@/lib/creator-listing";
import { onboardingDemo } from "@/lib/onboarding-demo";
import { AVAILABILITY_STEP, onboardingHandle, parsePresence, readOnboardingDraft, SIGNUP_DONE_STEP, workLinks, type OnboardingSnapshot } from "@/lib/onboarding";
import { markReferralEarnedOnPublish } from "@/lib/referrals";
import { getServiceSupabase } from "@/lib/server-supabase";
import { draftToCreator, onboardingToStudio, withSyncedPricing } from "@/lib/studio";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { MOCK_CREATORS } from "@/lib/mock-data";
import { EARLY_TRIAL_CREATORS, EARLY_TRIAL_DAYS, TRIAL_DAYS } from "@/lib/plans";

export const dynamic = "force-dynamic";
const NON_NAME_CHARACTER = new RegExp("[^\\p{Letter}\\p{Number}]", "gu");

function respond(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function load(req: Request, action?: "resume" | "start_new"): Promise<OnboardingSnapshot | null> {
  const verified = await readVerifiedPhone(req);
  if (!verified) return null;
  if (phoneDemoEnabled()) {
    let saved = onboardingDemo.drafts.get(verified.phone);
    if (!saved || (action === "start_new" && saved.listingId)) {
      saved = { id: `demo-${randomUUID()}`, version: 0, draft: null, published: false };
      onboardingDemo.drafts.set(verified.phone, saved);
    }
    return saved;
  }

  const service = getServiceSupabase();
  if (!service) throw new Error("Signup unavailable");
  const client = await getSupabaseServerClient();
  if (!client) throw new Error("Login unavailable");
  const current = (await client.auth.getUser()).data.user;
  const find = () => service.from("creator_onboarding")
    .select("profile_id, draft, version, listing_id, creator_profiles(listing_status)")
    .eq("phone", verified.phone).is("retired_at", null).maybeSingle();
  let result = await find();
  if (result.error) throw result.error;
  if (!action && (!result.data || current?.id !== result.data.profile_id)) return null;

  if (action) {
    const previous = action === "start_new" && result.data?.listing_id ? result.data.profile_id : null;
    if (previous || !result.data || current?.id !== result.data.profile_id) {
      // A reserved internal address lets Supabase issue its normal session without sending email.
      const existing = result.data && !previous ? await service.auth.admin.getUserById(result.data.profile_id) : null;
      if (existing?.error) throw existing.error;
      const digest = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
        .update(`rollr/onboarding/${verified.phone}${previous ? `/${previous}` : ""}`).digest("hex");
      const email = existing?.data.user?.email || `${digest}@phone.rollr.invalid`;
      const link = await service.auth.admin.generateLink({
        type: "magiclink", email, options: { data: { full_name: verified.name } },
      });
      if (link.error) throw link.error;
      const profileId = link.data.user.id;
      if (result.data && !previous && result.data.profile_id !== profileId) throw new Error("Signup identity changed");
      if (!result.data || previous) {
        const inserted = await service.rpc("claim_creator_onboarding", {
          p_phone: verified.phone, p_profile_id: profileId, p_previous_id: previous,
        });
        if (inserted.error || inserted.data !== true) throw new Error("Signup identity unavailable");
        result = await find();
        if (result.error || result.data?.profile_id !== profileId) throw new Error("Signup identity unavailable");
      }
      const session = await client.auth.verifyOtp({
        type: "email", token_hash: link.data.properties.hashed_token,
      });
      if (session.error || session.data.user?.id !== profileId) throw new Error("Login unavailable");
    }
  }

  const row = result.data;
  const listing = row?.creator_profiles as unknown as { listing_status: string } | null;
  return row ? {
    id: row.profile_id, version: row.version,
    draft: row.draft ? readOnboardingDraft(row.draft) : null,
    published: listing?.listing_status === "published",
    listingId: row.listing_id ?? undefined,
  } : null;
}

function withIssue(snapshot: OnboardingSnapshot) {
  const draft = snapshot.draft;
  if (!draft?.submitted || snapshot.published) return snapshot;
  return { ...snapshot, missing: snapshot.listingId ? "Your listing is waiting for a quick review." :
    onboardingPublishIssue(draft, true)?.message ?? "Choose another ROLLR link." };
}

export async function GET(req: Request) {
  try {
    const current = await load(req);
    if (current) return respond(withIssue(current));
    if (new URL(req.url).searchParams.get("optional") === "1") {
      return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
    return respond({ error: "Verify your WhatsApp number." }, 401);
  } catch {
    return respond({ error: "Couldn’t load your signup. Try again." }, 503);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body?.action === "resume" || body?.action === "start_new") {
      const current = await load(req, body.action);
      return current ? respond(withIssue(current)) : respond({ error: "Verify your WhatsApp number." }, 401);
    }
    const verified = await readVerifiedPhone(req);
    const current = verified && await load(req);
    if (!current || !verified) return respond({ error: "Verify your WhatsApp number." }, 401);
    if (body?.id !== current.id || body?.version !== current.version) {
      return respond({ error: "Your signup changed on another device." }, 409);
    }
    if (current.listingId) return respond(withIssue(current));
    if (!body.draft || typeof body.draft !== "object") return respond({ error: "Add your signup answers." }, 400);

    const draft = readOnboardingDraft(body.draft);
    if (draft.submitted && draft.busyDates === undefined) {
      draft.submitted = false;
      draft.step = AVAILABILITY_STEP;
    }
    const seen = new Set<string>();
    const proofs = await Promise.all(draft.photos.map(({ url, fingerprint, proof }) =>
      verifyOnboardingPhoto(verified.phone, url, fingerprint, proof)
    ));
    draft.photos = draft.photos.filter(({ fingerprint }, index) => {
      if (!proofs[index] || seen.has(fingerprint)) return false;
      seen.add(fingerprint);
      return true;
    });
    if (proofs.some((valid) => !valid)) {
      return respond({ error: "One of your photos needs to be uploaded again." }, 422);
    }
    const missing = onboardingPublishIssue(draft, true)?.message;
    const canPublish = draft.submitted && !missing;
    const handle = onboardingHandle(draft);
    const presence = parsePresence(draft.presence);
    const studio = onboardingToStudio(draft);
    const next: OnboardingSnapshot = { ...current, draft, version: current.version + 1 };

    if (phoneDemoEnabled()) {
      if (onboardingDemo.drafts.get(verified.phone)?.version !== current.version) {
        return respond({ error: "Your signup changed on another device." }, 409);
      }
      const reserved = MOCK_CREATORS.some((creator) => creator.handle === handle);
      if (canPublish && !reserved) {
        next.listingId = current.id;
        next.draft = { ...draft, step: SIGNUP_DONE_STEP };
        const now = Date.now();
        if (draft.busyDates) next.availabilityConfirmedAt = new Date(now).toISOString();
        const keys = [
          `phone:${verified.phone}`, `handle:${handle.replaceAll("_", "")}`,
          `name:${draft.name.toLowerCase().replace(NON_NAME_CHARACTER, "")}`,
          ...[presence.instagram, presence.website].filter(Boolean).map((value) => `presence:${value}`),
          ...draft.photos.map(({ fingerprint }) => `photo:${fingerprint}`),
          ...workLinks([...draft.clips, draft.filmLink]).map((link) => `clip:${link}`),
        ];
        if (!keys.some((key) => onboardingDemo.trialIdentities.has(key))) {
          next.published = true;
          keys.forEach((key) => onboardingDemo.trialIdentities.add(key));
          const creator = draftToCreator({ ...studio, listing_status: "published" });
          const trialDays = onboardingDemo.listings.size < EARLY_TRIAL_CREATORS ? EARLY_TRIAL_DAYS : TRIAL_DAYS;
          next.trialEndsAt = new Date(now + trialDays * 86_400_000).toISOString();
          onboardingDemo.listings.set(handle, {
            ...creator, is_sample: true, id: current.id, profile_id: current.id, handle,
            instagram_handle: presence.instagram, website_url: presence.website,
            cover_url: studio.works.find((work) => work.media_type === "image")?.url ?? "",
            published_at: new Date(now).toISOString(),
            availability_confirmed_at: next.availabilityConfirmedAt,
            trial_ends_at: next.trialEndsAt,
          });
        }
      }
      onboardingDemo.drafts.set(verified.phone, next);
      return respond(withIssue(next));
    }

    const service = getServiceSupabase();
    if (!service) throw new Error("Signup unavailable");
    const pricing = withSyncedPricing(studio);
    const listing = canPublish ? {
      handle, cities: studio.cities, sub_regions: studio.sub_regions, categories: studio.categories,
      service_modes: studio.service_modes, shoot_media: studio.shoot_media ?? ["photo"],
      portfolio_rule_id: studio.portfolio_rule_id, works: studio.works,
      pricing_packages: pricing.pricing_packages, category_prices: pricing.category_prices,
      edit_starting_price: pricing.edit_starting_price, portfolio_url: presence.website,
      website_url: presence.website, instagram_handle: presence.instagram,
      instagram_url: studio.links.instagram_url || null, showreel_url: studio.links.showreel_url || null,
    } : null;
    const save = (payload: typeof listing) => service.rpc("save_creator_onboarding", {
      p_profile_id: current.id, p_version: current.version,
      p_draft: payload ? { ...draft, step: SIGNUP_DONE_STEP, requestedHandle: handle } : draft, p_listing: payload,
    });
    let saved = await save(listing);
    if (listing && saved.error?.code === "23505" && saved.error.message.includes("creator_profiles_handle_key")) {
      saved = await save(null);
    }
    if (saved.error) throw saved.error;
    if (saved.data === null) return respond({ error: "Your signup changed on another device." }, 409);
    const updated = await load(req);
    if (!updated) throw new Error("Signup unavailable");
    if (updated.published) await markReferralEarnedOnPublish(service, current.id).catch(() => undefined);
    return respond(withIssue(updated));
  } catch {
    return respond({ error: "Couldn’t save your signup. Try again." }, 503);
  }
}
