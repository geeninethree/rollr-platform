const assert = require("node:assert/strict");
const { createHash, randomFillSync } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const output = path.resolve(".next/upload-test");
fs.mkdirSync(output, { recursive: true });
const fontConfig = path.join(output, "fonts.conf");
fs.writeFileSync(fontConfig, '<?xml version="1.0"?><fontconfig><cachedir prefix="relative">cache</cachedir></fontconfig>');
process.env.FONTCONFIG_FILE = fontConfig;
process.env.FONTCONFIG_PATH = output;

// Compile just the modules under test so the script can run directly in Node.
for (const source of ["lib/media/upload-limits.ts", "lib/media/process.ts", "lib/storage.ts"]) {
  const destination = path.join(output, source.replace(/\.ts$/, ".js"));
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  const { outputText } = ts.transpileModule(fs.readFileSync(source, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  fs.writeFileSync(destination, outputText);
}

const sharp = require("sharp");
const { processImage } = require(path.join(output, "lib/media/process.js"));
const { uploadCreatorImage } = require(path.join(output, "lib/storage.js"));
const { FAST_UPLOAD_TOO_LARGE_MESSAGE, LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES } = require(path.join(output, "lib/media/upload-limits.js"));

async function testBundledFont() {
  const text = { text: "ROLLR · @frame.test", font: "JetBrains Mono Medium 24", rgba: true };
  const fallback = await sharp({ text }).png().toBuffer().catch(() => null);
  const bundled = await sharp({
    text: { ...text, fontfile: path.resolve("assets/og/JetBrainsMono-Medium.ttf") },
  }).png().toBuffer();
  assert.notDeepEqual(bundled, fallback, "The font must come from the bundled file");
}

async function testImages() {
  const source = sharp({ create: { width: 1100, height: 680, channels: 3, background: "#283444" } });
  const fixtures = [
    ["jpeg", await source.clone().jpeg().withMetadata({ orientation: 6 }).toBuffer()],
    ["png", await source.clone().png().toBuffer()],
    ["webp", await source.clone().webp().toBuffer()],
  ];

  if (process.argv[2]) {
    fixtures.push(["heic", fs.readFileSync(process.argv[2])]);
  } else {
    try {
      fixtures.push(["heic", await source.clone().heif({ compression: "hevc" }).toBuffer()]);
    } catch {
      console.log("HEIC skipped: this sharp binary cannot encode HEVC. Pass a HEIC fixture as an argument to test decoding.");
    }
  }

  for (const [format, input] of fixtures) {
    const work = await processImage(input, { kind: "work", handle: "frame.test" });
    const avatar = await processImage(input, { kind: "avatar" });
    const metadata = await sharp(work.derivative).metadata();
    assert.equal(work.originalMime, `image/${format}`);
    assert.deepEqual(work.original, input);
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.exif, undefined);
    assert.equal(metadata.orientation, undefined);
    if (format === "jpeg") assert.deepEqual([work.width, work.height], [680, 1100]);
    assert.equal(work.watermarked, true);
    assert.equal(avatar.watermarked, false);
    assert.deepEqual([work.width, work.height], [avatar.width, avatar.height]);
    assert.notDeepEqual(work.derivative, avatar.derivative);
    await sharp(work.derivative).png().toFile(path.join(output, `watermark-${format}.png`));
    console.log(`Image pipeline passed for ${format}`);
  }
}

async function testUpload(original) {
  const photo = new File(["sample"], "photo.jpg", { type: "image/jpeg" });
  for (const [body, status] of [
    ["FUNCTION_PAYLOAD_TOO_LARGE", 413],
    [JSON.stringify({ error: "raw server error" }), 413],
  ]) {
    globalThis.fetch = async () => new Response(body, { status });
    assert.equal((await uploadCreatorImage(photo, "work")).error, FAST_UPLOAD_TOO_LARGE_MESSAGE);
  }
  globalThis.fetch = async () => new Response("<html>Gateway error</html>", { status: 502 });
  assert.match((await uploadCreatorImage(photo, "work")).error, /Try again/);

  globalThis.fetch = async () => Response.json({ error: "Please sign in first." }, { status: 401 });
  assert.deepEqual(await uploadCreatorImage(photo, "work"), { error: "Please sign in first.", signIn: true });
  globalThis.fetch = async (url, { body }) => {
    assert.equal(url, "/api/upload");
    assert.equal(await body.get("file").text(), "sample");
    return Response.json({ ok: true, url: "/small.webp" });
  };
  assert.deepEqual(await uploadCreatorImage(photo, "work"), { url: "/small.webp" });

  globalThis.fetch = async () => assert.fail("An oversized file reached fetch");
  const oversized = new File([new Uint8Array(MAX_PHOTO_BYTES + 1)], "photo.heic", { type: "image/heic" });
  assert.equal((await uploadCreatorImage(oversized, "work")).error, LARGE_PHOTO_MESSAGE);

  const large = new File([original], "photo.jpeg");
  const progress = [];
  let attempts = 0;
  globalThis.XMLHttpRequest = class {
    upload = {};
    open(method, url) {
      assert.equal(method, "PUT");
      assert.equal(url, "https://storage.test/signed");
    }
    setRequestHeader(name, value) { assert.deepEqual([name, value], ["content-type", "image/jpeg"]); }
    send(file) {
      assert.equal(file, large);
      this.upload.onprogress({ lengthComputable: true, loaded: file.size / 2, total: file.size });
      if (++attempts === 1) return this.onerror();
      this.status = 200;
      this.onload();
    }
  };
  const receipt = { url: "/public.webp", fingerprint: "fingerprint", proof: "receipt" };
  globalThis.fetch = async (url, { headers, body }) => {
    assert.equal(headers["x-rollr-upload"], "onboarding");
    if (url === "/api/upload/sign") {
      assert.deepEqual(JSON.parse(body), { kind: "work", size: large.size, contentType: "image/jpeg" });
      return Response.json({
        uploadId: "id", token: "token",
        upload: { url: "https://storage.test/signed", headers: { "content-type": "image/jpeg" } },
      });
    }
    assert.equal(url, "/api/upload/finish");
    assert.deepEqual(JSON.parse(body), { uploadId: "id", token: "token" });
    return Response.json({ ok: true, ...receipt });
  };
  assert.deepEqual(await uploadCreatorImage(large, "work", { onboarding: true, onProgress: (n) => progress.push(n) }), receipt);
  assert.equal(attempts, 2);
  assert.deepEqual(progress, [0.5, 0, 0.5, 1, 1]);
  console.log("Browser helper passed for fast path, 413, and full-size signup uploads with retry and progress");
}

// Load the actual route handlers and validation with fake authentication and storage.
function routeLoader(mocks) {
  const modules = new Map();
  function load(file) {
    file = path.resolve(file);
    if (modules.has(file)) return modules.get(file);
    const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    });
    const exports = {};
    new Function("require", "exports", outputText)((id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.startsWith("@/")) return load(id.slice(2) + ".ts");
      if (id.startsWith(".")) return load(path.join(path.dirname(file), id + ".ts"));
      return require(id);
    }, exports);
    modules.set(file, exports);
    return exports;
  }
  return load;
}

async function testRoutes(original) {
  const owner = "8a71a6a2-d3fb-4681-b392-0cd03686af42";
  let user = null;
  let allowed = true;
  let stored = null;
  let privatePath;
  let reads = 0;
  let derivative;
  let onboardingRetired = false;
  const backend = {
    name: "r2",
    async createSignedUpload(key, type, size) {
      privatePath = key;
      assert.match(key, new RegExp(`^${owner}/work-[a-f0-9-]+\\.jpg$`));
      assert.equal(type, "image/jpeg");
      assert.equal(size, original.length);
      return { url: "https://storage.test/signed", headers: { "content-type": type } };
    },
    async getPrivate(key) {
      reads++;
      assert.equal(key, privatePath);
      return stored && new Blob([stored]).stream();
    },
    async putPublic(key, bytes, type) {
      assert.match(key, new RegExp(`^${owner}/work-[a-f0-9-]+\\.webp$`));
      assert.equal(type, "image/webp");
      derivative = bytes;
      return `https://public.test/${key}`;
    },
    async removePrivate() { assert.fail("Finishing must keep the original"); },
  };
  const load = routeLoader({
    "@/lib/auth-phone": {
      phoneDemoEnabled: () => false,
      readVerifiedPhone: async () => ({ phone: "10000000000" }),
      signOnboardingPhoto: async () => "receipt",
    },
    "@/lib/onboarding": { readOnboardingDraft: (draft) => draft, onboardingHandle: (draft) => draft.handle },
    "@/lib/rate-limit": { hashRateKey: async () => "test", limit: async () => allowed },
    "@/lib/server-supabase": {
      clientIp: () => "127.0.0.1",
      getRouteSupabase: async () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
      getServiceSupabase: () => ({ from: (table) => ({
        select: () => ({ eq: () => ({
          is: (column, value) => {
            assert.equal(column, "retired_at");
            assert.equal(value, null);
            return { maybeSingle: async () => ({
              data: onboardingRetired ? null : { profile_id: owner, draft: { handle: "frame.test" } },
            }) };
          },
          maybeSingle: async () => ({ data: { instagram_handle: "frame.test" } }),
        }) }),
      }) }),
    },
    "@/lib/storage-backend": { getStorageBackend: () => backend },
  });
  process.env.SUPABASE_SERVICE_ROLE_KEY = "fake-key-for-local-tests-only";
  const sign = load("app/api/upload/sign/route.ts").POST;
  const finish = load("app/api/upload/finish/route.ts").POST;
  const post = (handler, body, headers = {}) => handler(new Request("https://rollr.test/upload", {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body),
  }));

  const photo = { kind: "work", size: original.length, contentType: "image/jpeg" };
  assert.equal((await post(sign, photo)).status, 401);
  user = { id: owner };
  allowed = false;
  assert.equal((await post(sign, photo)).status, 429);
  allowed = true;
  for (const [change, status] of [
    [{ kind: "../avatar" }, 400], [{ size: 0 }, 400], [{ size: 1.5 }, 400],
    [{ size: MAX_PHOTO_BYTES + 1 }, 413], [{ contentType: "image/svg+xml" }, 415],
  ]) {
    assert.equal((await post(sign, { ...photo, ...change })).status, status);
  }
  assert.equal(privatePath, undefined);
  const headers = { "x-rollr-upload": "onboarding" };
  onboardingRetired = true;
  assert.equal((await post(sign, photo, headers)).status, 401);
  onboardingRetired = false;
  const signed = await post(sign, { ...photo, kind: "avatar" }, headers);
  assert.equal(signed.status, 200);
  const { uploadId, token } = await signed.json();
  const done = { uploadId, token };
  user = null;
  assert.equal((await post(finish, done, headers)).status, 401);
  user = { id: "6efe3823-bab1-4d88-b056-77e8e92a0c5e" };
  assert.equal((await post(finish, done, headers)).status, 403);
  user = { id: owner };
  assert.equal((await post(finish, done)).status, 403);
  assert.equal((await post(finish, { uploadId }, headers)).status, 403);
  assert.equal((await post(finish, { ...done, uploadId: "../other" }, headers)).status, 403);
  assert.equal(reads, 0);
  assert.equal((await post(finish, done, headers)).status, 409);
  stored = Buffer.alloc(original.length + 1);
  assert.equal((await post(finish, done, headers)).status, 422);
  stored = Buffer.alloc(original.length);
  assert.equal((await post(finish, done, headers)).status, 422);
  assert.equal(derivative, undefined);
  stored = original;
  const finished = await post(finish, done, headers);
  assert.equal(finished.status, 200);
  const result = await finished.json();
  assert.equal(result.proof, "receipt");
  assert.equal(result.fingerprint, createHash("sha256").update(original).digest("hex"));
  assert.deepEqual([result.width, result.height, result.watermarked], [1600, 2400, true]);
  const image = await sharp(derivative).metadata();
  assert.equal(image.format, "webp");
  assert.equal(image.exif, undefined);
  assert.equal(image.orientation, undefined);
  assert.ok(result.url.startsWith("https://public.test/"));
  const expected = await processImage(original, { kind: "work", handle: "frame.test" });
  assert.deepEqual(derivative, expected.derivative);
  assert.equal(stored, original);
  assert.equal((await (await post(finish, done, headers)).json()).url, result.url);
  console.log("Sign/finish passed for ownership, validation, retry, and rotation, watermark and EXIF stripping on a 6000×4000 JPEG");
}

(async () => {
  await testBundledFont();
  await testImages();
  const original = await sharp(randomFillSync(Buffer.alloc(6000 * 4000 * 3)), {
    raw: { width: 6000, height: 4000, channels: 3 },
  }).jpeg({ quality: 90 }).withMetadata({ orientation: 6 }).withExifMerge({
    IFD3: { GPSLatitudeRef: "N", GPSLatitude: "19/1 0/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "72/1 0/1 0/1" },
  }).toBuffer();
  assert.ok(original.length > 3_000_000 && original.length <= MAX_PHOTO_BYTES);
  await testUpload(original);
  await testRoutes(original);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
