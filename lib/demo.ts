/**
 * Demo data switch. ONLY for local screenshots / design review.
 * Set NEXT_PUBLIC_DEMO_DATA=1 to fall back to the sample creators in
 * lib/mock-data.ts when Supabase is not configured or returns nothing.
 * Never set this in production: sample creators are fake.
 */
export const DEMO_DATA = process.env.NEXT_PUBLIC_DEMO_DATA === "1";
