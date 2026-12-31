const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

function loadProject(overrides = {}) {
  const loaded = new Map();
  function load(file) {
    if (loaded.has(file)) return loaded.get(file).exports;
    const mod = { exports: {} };
    loaded.set(file, mod);
    const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    const code = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const requireModule = (id) => {
      if (Object.hasOwn(overrides, id)) return overrides[id];
      if (id.startsWith("@/")) return load(id.slice(2) + ".ts");
      return require(id);
    };
    new Function("require", "module", "exports", code)(requireModule, mod, mod.exports);
    return mod.exports;
  }
  return load;
}

test("directory rows carry the sample flag and concierge links only to real enquiries", () => {
  const load = loadProject();
  const { rowToCreatorCard } = load("lib/directory.ts");
  const { conciergeSearch } = load("lib/concierge.ts");
  const { MOCK_CREATORS } = load("lib/mock-data.ts");
  assert.ok(MOCK_CREATORS.length > 0);
  assert.ok(MOCK_CREATORS.every(({ is_sample }) => is_sample));

  const row = {
    id: "sample", handle: "sample", cities: ["Mumbai"], categories: ["Wedding"],
    listing_status: "published", profiles: { full_name: "Sample Photographer" },
  };
  const sample = rowToCreatorCard({ ...row, is_sample: true });
  const real = rowToCreatorCard({ ...row, id: "real", handle: "real", profiles: { full_name: "Real Photographer" } });
  assert.equal(sample.is_sample, true);
  assert.equal(real.is_sample, false);
  const reply = conciergeSearch("Photographer in Mumbai", "/", [sample, real]);
  const [sampleCard, realCard] = reply.cards;
  assert.equal(sampleCard.isSample, true);
  assert.equal(sampleCard.briefHref, undefined);
  assert.equal(realCard.isSample, false);
  assert.match(realCard.briefHref, /creator=real/);
  assert.equal(conciergeSearch("Photographer in Mumbai", "/", [sample]).action, undefined);
});

test("direct enquiry API blocks samples and still inserts and notifies for real listings", async () => {
  let sample = true;
  let insertError;
  const inserts = [];
  const notifications = [];
  const svc = {
    from(table) {
      if (table === "creator_profiles") {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { is_sample: sample } }) }) }) };
      }
      assert.equal(table, "inquiries");
      return {
        insert(fields) {
          inserts.push(fields);
          return { select: () => ({ single: async () => ({ data: { id: "enquiry" }, error: insertError }) }) };
        },
      };
    },
  };
  const load = loadProject({
    "@/lib/auth-phone": { readVerifiedPhone: async () => ({ name: "Client", phone: "919000000001" }) },
    "@/lib/briefs-server": {
      BRIEF_ID: /^[a-f0-9-]{36}$/,
      briefJson: (value, status) => Response.json(value, { status }),
    },
    "@/lib/notify": { notifyNewBrief: async (_svc, id) => notifications.push(id) },
    "@/lib/rate-limit": { hashRateKey: async () => "fixture", limit: async () => true },
    "@/lib/server-supabase": { clientIp: () => "127.0.0.1", getRouteSupabase: async () => null, getServiceSupabase: () => svc },
    "@/lib/turnstile": { verifyTurnstile: async () => ({ ok: true }) },
  });
  const { POST } = load("app/api/briefs/route.ts");
  const creatorId = "00000000-0000-4000-8000-000000000001";
  const send = () => POST(new Request("http://localhost/api/briefs", {
    method: "POST",
    body: JSON.stringify({ creator_id: creatorId, message: "Wedding photos", brief_type: "shoot", consent: true }),
  }));

  assert.equal((await send()).status, 409);
  assert.deepEqual(inserts, []);
  assert.deepEqual(notifications, []);

  sample = false;
  assert.equal((await send()).status, 200);
  assert.equal(inserts[0].creator_id, creatorId);
  assert.deepEqual(notifications, ["enquiry"]);

  insertError = { message: "CREATOR_NOT_TAKING_BOOKINGS: SAMPLE_PROFILE" };
  const rejected = await send();
  assert.equal(rejected.status, 409);
  assert.match((await rejected.json()).error, /Sample profile/);
  assert.deepEqual(notifications, ["enquiry"]);
});
