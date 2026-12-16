const digitWord = String.raw`(?:zero|one|two|three|four|five|six|seven|eight|nine)`;
const digit = String.raw`(?:\d|${digitWord}\b)`;
const writtenPhone = new RegExp(String.raw`\b${digit}(?:[\s().,/–—-]+${digit}){7,}\b`, "gi");

export function maskContact(text: string) {
  return text
    .replace(/[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .replace(/([0-9])\uFE0F?\u20E3/g, "$1")
    .replace(/[\uFF10-\uFF19\uFF20]/g, (char) => char.normalize("NFKC"))
    .replace(/[\w.+%-]+(?:@|\s*(?:\[at\]|\(at\))\s*)[\w-]+(?:(?:\.|\s*(?:\[dot\]|\(dot\))\s*)[\w-]+)+/gi, "[email hidden]")
    .replace(/(?:\b(?:https?:\/\/|www\.)|\b(?:instagram\.com|instagr\.am|wa\.me|t\.me|api\.whatsapp\.com)\/)[^\s<>"']+/gi, "[link hidden]")
    .replace(/\b(?:insta(?:gram)?|ig)\s*[:=]\s*@?[\w.]+|(?<![\w@])@[\w.]+/gi, "[handle hidden]")
    .replace(/\+?\d(?:[\s().,/–—-]*\d){7,}/g, "[phone hidden]")
    .replace(writtenPhone, "[phone hidden]");
}
