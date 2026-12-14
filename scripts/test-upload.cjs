const assert = require("node:assert/strict");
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
const { LARGE_PHOTO_MESSAGE, MAX_PHOTO_BYTES } = require(path.join(output, "lib/media/upload-limits.js"));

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

async function testUpload() {
  const photo = new File(["sample"], "photo.jpg", { type: "image/jpeg" });
  for (const [body, status] of [
    ["FUNCTION_PAYLOAD_TOO_LARGE", 413],
    [JSON.stringify({ error: "raw server error" }), 413],
    ["<html>Gateway error</html>", 502],
  ]) {
    globalThis.fetch = async () => new Response(body, { status });
    assert.equal((await uploadCreatorImage(photo, "work")).error, LARGE_PHOTO_MESSAGE);
  }

  globalThis.fetch = async () => Response.json({ error: "Please sign in first." }, { status: 401 });
  assert.deepEqual(await uploadCreatorImage(photo, "work"), { error: "Please sign in first.", signIn: true });

  const large = new File([new Uint8Array(MAX_PHOTO_BYTES + 1)], "photo.heic", { type: "image/heic" });
  globalThis.createImageBitmap = async () => { throw new Error("Unsupported image"); };
  globalThis.Image = class { async decode() { throw new Error("Unsupported image"); } };
  globalThis.fetch = async () => assert.fail("An oversized file reached fetch");
  assert.equal((await uploadCreatorImage(large, "work")).error, LARGE_PHOTO_MESSAGE);

  globalThis.createImageBitmap = async () => ({ width: 4000, height: 3000, close() {} });
  const sizes = [];
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ drawImage: (_image, _x, _y, width, height) => sizes.push([width, height]) }),
      toBlob: (resolve) => resolve(new Blob([new Uint8Array(sizes.length === 1 ? MAX_PHOTO_BYTES + 1 : 100)], { type: "image/jpeg" })),
    }),
  };
  globalThis.fetch = async (_url, { body }) => {
    assert.equal(body.get("file").size, 100);
    assert.equal(body.get("file").type, "image/jpeg");
    return Response.json({ ok: true, url: "/public.webp" });
  };
  assert.deepEqual(await uploadCreatorImage(large, "work"), { url: "/public.webp" });
  assert.deepEqual(sizes, [[2000, 1500], [1000, 750]]);
  console.log("Upload checks passed for 413, non-JSON, sign-in and oversized photos");
}

(async () => {
  await testBundledFont();
  await testImages();
  await testUpload();
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
