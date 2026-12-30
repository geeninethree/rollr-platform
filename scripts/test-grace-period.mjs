import assert from "node:assert/strict";
import { creatorIsDiscoverable, creatorIsListed, planState } from "../lib/plans.ts";

const day = 86_400_000;
const end = Date.parse("2026-12-16T12:00:00Z");
const iso = (time) => new Date(time).toISOString();
const trial = { listing_status: "published", sub_status: "inactive", trial_ends_at: iso(end) };
const paid = { ...trial, sub_status: "active", trial_ends_at: iso(end - 30 * day), paid_until: iso(end) };

for (const [listing, after, previousKind] of [[trial, "trial", "free"], [paid, "paid", "paid"]]) {
  assert.equal(planState(listing, end - day).kind, previousKind);
  assert.equal(creatorIsListed(listing, end - day), true);
  assert.deepEqual(planState(listing, end), { kind: "grace", daysLeft: 2, after });
  assert.deepEqual(planState(listing, end + day), { kind: "grace", daysLeft: 1, after });
  assert.equal(creatorIsListed(listing, end + day), true);
  assert.equal(creatorIsListed(listing, end + 2 * day - 1), true);
  assert.equal(creatorIsListed(listing, end + 2 * day), false);
  assert.equal(creatorIsListed(listing, end + 2 * day + 1), false);
}

const earlierPayment = { ...trial, sub_status: "active", paid_until: iso(end - 3 * day) };
assert.deepEqual(planState(earlierPayment, end + day), { kind: "grace", daysLeft: 1, after: "trial" });
assert.equal(creatorIsListed({ ...paid, listing_status: "draft" }, end + day), false);
assert.equal(creatorIsListed({ ...trial, trial_ends_at: null }, end), false);
assert.equal(creatorIsListed({ ...paid, sub_status: "inactive" }, end - day), false);

console.log("Trial and paid grace periods end exactly 48 hours after the later end date.");

assert.equal(creatorIsDiscoverable(trial, end + 2 * day), true);
assert.equal(creatorIsDiscoverable({ ...trial, listing_status: "pending_review" }, end + 2 * day), false);
