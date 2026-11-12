/** Budget bands a client picks in a brief. Max is inclusive; null = no ceiling. */
export type BudgetBand = { id: string; label: string; max: number | null };

export const BUDGET_BANDS: BudgetBand[] = [
  { id: "u10k", label: "Under ₹10k", max: 10000 },
  { id: "u25k", label: "Up to ₹25k", max: 25000 },
  { id: "u50k", label: "Up to ₹50k", max: 50000 },
  { id: "u1l", label: "Up to ₹1L", max: 100000 },
  { id: "1lplus", label: "₹1L+", max: null },
];

export function bandById(id: string | null | undefined) {
  return BUDGET_BANDS.find((b) => b.id === id);
}

/**
 * A creator "fits" a band when their starts-from price is within it.
 * Price 0 (on request) fits every band.
 */
export function fitsBudget(startsFrom: number, band: BudgetBand | undefined) {
  if (!band || band.max === null) return true;
  if (!startsFrom) return true;
  return startsFrom <= band.max;
}
