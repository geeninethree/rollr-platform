const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "../lib/brief-contact.ts"), "utf8");
const compiled = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
const loaded = { exports: {} };
new Function("exports", compiled)(loaded.exports);
const { maskContact } = loaded.exports;

for (const [label, input, expected] of [
  ["separated phone digits", "Call +91 (123) 456-7890", "Call [phone hidden]"],
  ["keycap digits", "1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 0️⃣", "[phone hidden]"],
  ["full-width digits and invisible separators", "１２３４５\u200b６７８９０", "[phone hidden]"],
  ["written phone digits", "one two three four five six seven eight nine zero", "[phone hidden]"],
  ["Instagram label", "Find me on insta: example.photo", "Find me on [handle hidden]"],
  ["social handle", "DM @example.photo", "DM [handle hidden]"],
  ["social link", "See instagram.com/example.photo", "See [link hidden]"],
  ["full link", "See https://example.invalid/contact", "See [link hidden]"],
  ["email", "Write to artist@example.invalid. Thanks!", "Write to [email hidden]. Thanks!"],
  ["spaced email", "artist [at] example [dot] invalid", "[email hidden]"],
  ["everyday brief", "5 reels, 3 revisions and a 7 pm delivery.", "5 reels, 3 revisions and a 7 pm delivery."],
]) {
  test(label, () => {
    assert.equal(maskContact(input), expected);
    assert.equal(maskContact(expected), expected);
  });
}
