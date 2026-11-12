import { NextResponse } from "next/server";

/** Replaced by /api/briefs (server insert + one-time notify from DB data). */
export async function POST() {
  return NextResponse.json(
    { ok: false, error: "Gone: briefs notify from /api/briefs" },
    { status: 410 }
  );
}
