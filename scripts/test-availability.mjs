import assert from "node:assert/strict";
import { isAvailabilityStale, isBusy, needsAvailabilityCheck } from "../lib/busy-dates.ts";

const confirmedAt = "2026-12-16T12:00:00Z";
const confirmed = Date.parse(confirmedAt);
const threeDays = 72 * 60 * 60 * 1000;

assert.equal(isAvailabilityStale(null, confirmed), true);
assert.equal(isAvailabilityStale("invalid", confirmed), true);
assert.equal(isAvailabilityStale(confirmedAt, confirmed + threeDays - 1), false);
assert.equal(isAvailabilityStale(confirmedAt, confirmed + threeDays), true);
assert.equal(isAvailabilityStale(confirmedAt, confirmed + threeDays + 1), true);
assert.equal(needsAvailabilityCheck(null, new Date(confirmed)), true);
assert.equal(needsAvailabilityCheck(confirmedAt, new Date("2026-12-16T18:29:59Z")), false);
assert.equal(needsAvailabilityCheck(confirmedAt, new Date("2026-12-16T18:30:00Z")), true);
assert.equal(isBusy(["2026-12-20"], "2026-12-20"), true);
assert.equal(isBusy(["2026-12-20"], "2026-12-21"), false);

console.log("Availability becomes stale at 72 hours. Daily checks roll over at midnight in India.");
