/**
 * Suggested payment split on a booking confirmation. Default 30/40/30,
 * last part on delivery. Creator can edit; parts must add up to 100.
 */
export type SplitPart = { label: string; percent: number; when: string };

export const DEFAULT_SPLIT: SplitPart[] = [
  { label: "Advance", percent: 30, when: "to confirm the date" },
  { label: "On the day", percent: 40, when: "on the event day" },
  { label: "On delivery", percent: 30, when: "when you get the photos/film" },
];

export function splitIsValid(parts: SplitPart[]) {
  return (
    parts.length > 0 &&
    parts.every((p) => p.percent >= 0 && p.percent <= 100) &&
    parts.reduce((a, p) => a + p.percent, 0) === 100
  );
}

/** Amounts in rupees, rounding the remainder onto the last part. */
export function splitAmounts(total: number, parts: SplitPart[]) {
  const amounts = parts.map((p) => Math.floor((total * p.percent) / 100));
  const diff = total - amounts.reduce((a, b) => a + b, 0);
  if (amounts.length) amounts[amounts.length - 1] += diff;
  return amounts;
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** "Pay ₹7,500 now to confirm the date, ₹10,000 on the event day, and ₹7,500 when you get the photos/film." */
export function splitInWords(total: number, parts: SplitPart[]) {
  const amounts = splitAmounts(total, parts);
  const bits = parts.map((p, i) =>
    i === 0 ? `${inr(amounts[i])} now ${p.when}` : `${inr(amounts[i])} ${p.when}`
  );
  const last = bits.pop();
  return `Pay ${bits.length ? `${bits.join(", ")}, and ${last}` : last}.`;
}
