import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { phoneDemoEnabled, readVerifiedPhone, verifyOnboardingPhoto } from "@/lib/auth-phone";
import { onboardingPublishIssue } from "@/lib/creator-listing";
import { onboardingDemo } from "@/lib/onboarding-demo";
import { onboardingHandle, parsePresence, readOnboardingDraft, type OnboardingSnapshot } from "@/lib/onboarding";
import { markReferralEarnedOnPublish } from "@/lib/referrals";
import { getServiceSupabase } from "@/lib/server-supabase";
import { draftToCreator, onboardingToStudio, withSyncedPricing } from "@/lib/studio";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { MOCK_CREATORS } from "@/lib/mock-data";

export const dynamic = "force-dynamic";

function respond(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function load(req: Request, resume = false): Promise<OnboardingSnapshot | null> {
  const verified = await readVerifiedPhone(req);
  if (!verified) return null;
  if (phoneDemoEnabled()) {
    let saved = onboardingDemo.drafts.get(verified.phone);
    if (!saved) {
      saved = { id: `demo-${randomUUID()}`, version: 0, draft: null, published: false };
      onboardingDemo.drafts.set(verified.phone, saved);
    }
    return saved;
  }

  const service = getServiceSupabase();
  if (!service) throw new Error("Signup unavailable");
  const find = () => service.from("creator_onboarding")
    .select("profile_id, draft, version, listing_id, creator_profiles(listing_status)")
    .eq("phone", verified.phone).maybeSingle();
  let result = await find();
  if (result.error) throw result.error;
  if (!resume && !result.data) return null;
  const client = await getSupabaseServerClient();
  if (!client) throw new Error("Login unavailable");
  const current = (await client.auth.getUser()).data.user;
  if (!resume && current?.id !== result.data?.profile_id) return null;

  if (resume) {
    if (!result.data || current?.id !== result.data.profile_id) {
      // A reserved internal address lets Supabase issue its normal session without sending email.
      const existing = result.data ? await service.auth.admin.getUserById(result.data.profile_id) : null;
      if (existing?.error) throw existing.error;
      const digest = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
        .update(`rollr/onboarding/${verified.phone}`).digest("hex");
      const email = existing?.data.user?.email || `${digest}@phone.rollr.invalid`;
      const link = await service.auth.admin.generateLink({
        type: "magiclink", email, options: { data: { full_name: verified.name } },
      });
      if (link.error) throw link.error;
      const profileId = link.data.user.id;
      if (result.data && result.data.profile_id !== profileId) throw new Error("Signup identity changed");
      if (!result.data) {
        const inserted = await service.from("creator_onboarding")
          .upsert({ phone: verified.phone, profile_id: profileId }, { onConflict: "phone", ignoreDuplicates: true });
        if (inserted.error) throw inserted.error;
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
  return { ...snapshot, missing: snapshot.listingId ? "Open Studio to check your listing." :
    onboardingPublishIssue(draft, true)?.message ?? "Choose another ROLLR link." };
}

export async function GET(req: Request) {
  try {
    const current = await load(req);
    return current ? respond(withIssue(current)) : respond({ error: "Verify your WhatsApp number." }, 401);
  } catch {
    return respond({ error: "Couldn’t load your signup. Try again." }, 503);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body?.action === "resume") {
      const current = await load(req, true);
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
    const studio = onboardingToStudio(draft);
    const next: OnboardingSnapshot = { ...current, draft, version: current.version + 1 };

    if (phoneDemoEnabled()) {
      if (onboardingDemo.drafts.get(verified.phone)?.version !== current.version) {
        return respond({ error: "Your signup changed on another device." }, 409);
      }
      const reserved = onboardingDemo.listings.has(handle) || MOCK_CREATORS.some((creator) => creator.handle === handle);
      if (canPublish && !reserved) {
        next.published = true;
        next.listingId = current.id;
        next.draft = { ...draft, step: 6 };
        const creator = draftToCreator({ ...studio, listing_status: "published" });
        const presence = parsePresence(draft.presence);
        onboardingDemo.listings.set(handle, {
          ...creator, id: current.id, profile_id: current.id, handle,
          instagram_handle: presence.instagram, website_url: presence.website,
          cover_url: studio.works.find((work) => work.media_type === "image")?.url ?? "",
          published_at: new Date().toISOString(),
        });
      }
      onboardingDemo.drafts.set(verified.phone, next);
      return respond(withIssue(next));
    }

    const service = getServiceSupabase();
    if (!service) throw new Error("Signup unavailable");
    const presence = parsePresence(draft.presence);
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
      p_draft: payload ? { ...draft, step: 6 } : draft, p_listing: payload,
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
