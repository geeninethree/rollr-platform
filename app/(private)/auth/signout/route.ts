import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { PHONE_ATTEMPT_COOKIE, PHONE_COOKIE } from "@/lib/auth-phone/shared";

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origin = new URL(request.url).origin;

  if (url && anonKey) {
    const cookieStore = await cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            /* ignore */
          }
        },
      },
    });
    await supabase.auth.signOut();
  }

  const response = NextResponse.redirect(`${origin}/`, { status: 303 });
  response.cookies.set(PHONE_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(PHONE_ATTEMPT_COOKIE, "", { path: "/api/auth-phone", maxAge: 0 });
  return response;
}
