// Run against a local standalone demo with NEXT_PUBLIC_DEMO_DATA=1.
import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const get = (path, options) => fetch(new URL(path, base), options);

test("shortlists omit expired creators and show the empty state when nobody can take briefs", async () => {
  const mixed = await get("/s/aaravmehta.priyashah");
  assert.equal(mixed.status, 200);
  const html = await mixed.text();
  assert.match(html, /Priya Shah/);
  assert.doesNotMatch(html, /Aarav Mehta/);
  const expired = await get("/s/aaravmehta");
  assert.match(await expired.text(), /There are no available creators on this shortlist/);
});

test("an expired showcase keeps its direct link but stays out of the sitemap", async () => {
  const [showcase, sitemap] = await Promise.all([get("/c/aaravmehta"), get("/sitemap.xml")]);
  assert.equal(showcase.status, 200);
  const html = await showcase.text();
  assert.match(html, /Not taking bookings right now/);
  assert.match(html, /name="robots" content="noindex/);
  const xml = await sitemap.text();
  assert.match(xml, /@priyashah/);
  assert.doesNotMatch(xml, /@aaravmehta/);
});

for (const image of ["opengraph-image", "story"]) {
  test(`${image} requires a fresh lookup and is unavailable for unknown creators`, async () => {
    const active = await get(`/c/priyashah/${image}`);
    assert.equal(active.status, 200);
    assert.match(active.headers.get("content-type") ?? "", /^image\/png/);
    assert.match(active.headers.get("cache-control") ?? "", /no-store/);
    await active.arrayBuffer();

    const unknown = await get(`/c/missing_profile_task_09/${image}`);
    assert.equal(unknown.status, 404);
    assert.match(unknown.headers.get("cache-control") ?? "", /no-store/);
  });
}

test("the demo brief keeps chat text masked and shares the hand-off only after acceptance", async () => {
  let cookies = new Map();
  async function sessionRequest(path, method = "GET", body) {
    const headers = new Headers({ cookie: Array.from(cookies.values()).join("; ") });
    if (body) headers.set("content-type", "application/json");
    const response = await get(path, { method, headers, body: body && JSON.stringify(body) });
    for (const value of response.headers.getSetCookie()) {
      const pair = value.split(";")[0];
      cookies.set(pair.split("=")[0], pair);
    }
    return response;
  }

  const phone = `919${String(Date.now()).slice(-9)}`;
  const start = await sessionRequest("/api/auth-phone/start", "POST", { name: "Demo client", phone });
  assert.equal(start.status, 200);
  const { id: verification } = await start.json();
  const verify = await sessionRequest("/api/auth-phone/demo-verify", "POST", { id: verification });
  assert.deepEqual(await verify.json(), { ok: true });
  const status = await sessionRequest(`/api/auth-phone/status?id=${verification}`);
  assert.deepEqual(await status.json(), { verified: true });

  const brief = { brief_type: "shoot", message: "Event photos. Find me on insta: example.photo", consent: true };
  const expired = await sessionRequest("/api/briefs", "POST", { ...brief, creator_id: "c1" });
  assert.equal(expired.status, 409);
  const created = await sessionRequest("/api/briefs", "POST", { ...brief, creator_id: "c2" });
  assert.equal(created.status, 200);
  const { id } = await created.json();
  const path = `/api/briefs/${id}`;
  const reply = await sessionRequest(`${path}?as=creator`, "POST", { body: "Email artist [at] example [dot] invalid" });
  assert.equal(reply.status, 201);

  const pending = await (await sessionRequest(path)).json();
  assert.equal(pending.brief.message, "Event photos. Find me on [handle hidden]");
  assert.equal(pending.messages[0].body, "Email [email hidden]");
  assert.equal(pending.whatsappUrl, undefined);
  const accept = await sessionRequest(path, "PATCH", { status: "accepted" });
  assert.equal(accept.status, 200);
  const accepted = await (await sessionRequest(path)).json();
  assert.equal(accepted.messages[0].body, "Email [email hidden]");
  assert.match(accepted.whatsappUrl, /^https:\/\/wa\.me\//);
  assert.equal(accepted.review, "confirm");

  assert.equal((await sessionRequest(path, "PUT", { action: "review", rating: 5 })).status, 409);
  const unauthenticated = await get(path, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "confirm_booking" }),
  });
  assert.equal(unauthenticated.status, 401);
  assert.equal((await sessionRequest(path, "PUT", { action: "confirm_booking" })).status, 200);
  assert.equal((await (await sessionRequest(path)).json()).review, "write");
  assert.equal((await sessionRequest(path, "PUT", { action: "review", rating: 5 })).status, 200);
  assert.equal((await sessionRequest(path, "PUT", { action: "review", rating: 5 })).status, 409);
  assert.equal((await (await sessionRequest(path)).json()).review, "submitted");
});
