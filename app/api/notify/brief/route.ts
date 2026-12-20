import { NextResponse } from "next/server";

/** Replaced by /api/briefs (server insert + one-time notify from DB data). */
export async function POST() {
  return NextResponse.json(
    { ok: false, error: "This notification is sent automatically when an enquiry is submitted." },
    { status: 410 }
  );
}
