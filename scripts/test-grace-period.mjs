import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { creatorIsDiscoverable, creatorIsListed, planState } from "../lib/plans.ts";

const plans = await readFile(new URL("../lib/plans.ts", import.meta.url), "utf8");
const paidPlans = plans.replace(/export const LAUNCH_FREE = (true|false);/, "export const LAUNCH_FREE = false;");
const { creatorIsListed: isListedWithPaidPlans } = await import(
  `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(paidPlans)).toString("base64")}`
);

const day = 86_400_000;
const end = Date.parse("2026-12-16T12:00:00Z");
const iso = (time) => new Date(time).toISOString();
const trial = { listing_status: "published", sub_status: "inactive", trial_ends_at: iso(end) };
const paid = { ...trial, sub_status: "active", trial_ends_at: iso(end - 30 * day), paid_until: iso(end) };

for (const [listing, after, previousKind] of [[trial, "trial", "free"], [paid, "paid", "paid"]]) {
  assert.equal(planState(listing, end - day).kind, previousKind);
  assert.equal(isListedWithPaidPlans(listing, end - day), true);
  assert.deepEqual(planState(listing, end), { kind: "grace", daysLeft: 2, after });
  assert.deepEqual(planState(listing, end + day), { kind: "grace", daysLeft: 1, after });
  assert.equal(isListedWithPaidPlans(listing, end + day), true);
  assert.equal(isListedWithPaidPlans(listing, end + 2 * day - 1), true);
  assert.equal(isListedWithPaidPlans(listing, end + 2 * day), false);
  assert.equal(isListedWithPaidPlans(listing, end + 2 * day + 1), false);
}

const earlierPayment = { ...trial, sub_status: "active", paid_until: iso(end - 3 * day) };
assert.deepEqual(planState(earlierPayment, end + day), { kind: "grace", daysLeft: 1, after: "trial" });
assert.equal(isListedWithPaidPlans({ ...paid, listing_status: "draft" }, end + day), false);
assert.equal(isListedWithPaidPlans({ ...trial, trial_ends_at: null }, end), false);
assert.equal(isListedWithPaidPlans({ ...paid, sub_status: "inactive" }, end - day), false);

console.log("Trial and paid grace periods end exactly 48 hours after the later end date.");

assert.equal(creatorIsListed(trial, end + 2 * day), true);
assert.equal(creatorIsListed({ ...trial, trial_ends_at: null }, end), true);
assert.equal(creatorIsListed({ ...trial, listing_status: "draft" }, end), false);
assert.equal(creatorIsDiscoverable(trial, end + 2 * day), true);
assert.equal(creatorIsDiscoverable({ ...trial, listing_status: "pending_review" }, end + 2 * day), false);
