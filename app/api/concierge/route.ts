import { NextResponse } from "next/server";
import { conciergeFaq, conciergeSearch } from "@/lib/concierge";
import { loadDirectory } from "@/lib/public-directory";

export async function POST(request: Request) {
  const input: { prompt?: unknown; pathname?: unknown } | null = await request.json().catch(() => null);
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  const pathname = typeof input?.pathname === "string" ? input.pathname.slice(0, 160) : "/";
  if (!prompt || prompt.length > 600) {
    return NextResponse.json({ error: "Write a question up to 600 characters." }, { status: 400 });
  }

  const faq = conciergeFaq(prompt);
  if (faq) return NextResponse.json(faq);
  const { creators, demo } = await loadDirectory().catch(() => ({ creators: [], demo: false }));
  const reply = conciergeSearch(prompt, pathname, creators);
  if (demo && reply.cards?.length) reply.text += " These are sample listings in demo mode.";
  return NextResponse.json(reply);
}
