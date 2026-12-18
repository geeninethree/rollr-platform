// Run against a fresh local demo process.
import assert from "node:assert/strict";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const unique = Date.now().toString(36);

function session(index) {
  const cookies = new Map();
  return async (path, body) => {
    const response = await fetch(new URL(path, base), {
      method: body ? "POST" : "GET",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `192.0.2.${index + 1}`,
        cookie: Array.from(cookies.values()).join("; "),
      },
      body: body && JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      cookies.set(pair.split("=")[0], pair);
    }
    const json = await response.json();
    assert.equal(response.status, 200, JSON.stringify(json));
    return json;
  };
}

const draft = (index) => ({
  roles: ["videographer"], ruleId: "video", name: `Demo Creator ${unique} ${index}`,
  city: "Mumbai", presence: `@demo_${unique}_${index}`, handle: `demo_${unique}_${index}`,
  clips: [1, 2, 3].map((offset) => `https://vimeo.com/${10000 + index * 10 + offset}`),
  filmLink: `https://vimeo.com/${10000 + index * 10 + 4}`,
  step: 6, submitted: true, price: "20000", busyDates: [],
});

const save = (request, state, changes) => request("/api/onboarding", {
  id: state.id, version: state.version, draft: changes,
});

for (let index = 0; index < 11; index++) {
  const request = session(index);
  const challenge = await request("/api/auth-phone/start", { name: "Demo creator", phone: `9180090000${String(index).padStart(2, "0")}` });
  await request("/api/auth-phone/demo-verify", { id: challenge.id });
  assert.equal((await request(`/api/auth-phone/status?id=${challenge.id}`)).verified, true);
  const state = await request("/api/onboarding", { action: "resume" });
  let live = await save(request, state, draft(index));
  assert.equal(live.published, true);
  const duration = Math.round((Date.parse(live.trialEndsAt) - Date.now()) / 86_400_000);
  assert.equal(duration, index < 10 ? 30 : 15);
  assert.deepEqual(await save(request, live, draft(index)), live);

  if (index === 0) {
    const fresh = await request("/api/onboarding", { action: "start_new" });
    assert.notEqual(fresh.id, live.id);
    assert.equal(fresh.draft, null);
    live = await save(request, fresh, draft(40));
    assert.equal(live.published, false);
    assert.match(live.missing, /waiting for a quick review/);
  }
}

console.log("First 10 publications get 30 days, the 11th gets 15, and the repeated number goes to review.");
