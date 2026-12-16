import Link from "next/link";
import { PLAN_COPY } from "@/lib/plans";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { Logo } from "@/components/brand/logo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSessionUser } from "@/lib/auth";
import { ensureCreatorRole } from "@/lib/creator-listing";
import { claimRecruiterPath } from "@/lib/roles";
import { getSupabaseServerClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams: Promise<{ next?: string; ref?: string; role?: string }>;
};

export const metadata = {
  title: "Sign up",
  description: "Create a ROLLR account",
};

export default async function SignupPage({ searchParams: query }: PageProps) {
  const searchParams = await query;
  const user = await getSessionUser();
  const roleParam = searchParams?.role;
  const asCreator =
    roleParam === "creator" || Boolean(searchParams?.ref);
  const asRecruiter = roleParam === "recruiter";
  const next =
    searchParams?.next ||
    (asCreator ? "/studio" : asRecruiter ? "/job-board" : "/");

  // Already signed in: claim the intended path instead of a silent no-op redirect
  if (user) {
    const supabase = await getSupabaseServerClient();
    if (supabase && asRecruiter) {
      await claimRecruiterPath(supabase, user.id, {
        full_name:
          (user.user_metadata?.full_name as string) ||
          user.email?.split("@")[0],
        notes: "Claimed via /signup?role=recruiter while signed in",
      });
      redirect("/job-board?recruiter=waitlisted");
    }
    if (supabase && asCreator) {
      await ensureCreatorRole(
        supabase,
        user.id,
        (user.user_metadata?.full_name as string) || user.email?.split("@")[0]
      );
      redirect(next.startsWith("/") ? next : "/studio");
    }
    redirect(next.startsWith("/") ? next : "/");
  }

  const defaultRole =
    asCreator || searchParams?.ref
      ? "creator"
      : asRecruiter
        ? "recruiter"
        : undefined;

  return (
    <div className="bg-grid-fade min-h-[70vh]">
      <div className="mx-auto flex max-w-md flex-col gap-8 px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo href="/" size="lg" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {asCreator
                ? "Sign up as creator"
                : asRecruiter
                  ? "Sign up as recruiter"
                  : "Create your account"}
            </h1>
            <p className="mt-1.5 text-sm text-white/40">
              {asCreator
                ? PLAN_COPY.long
                : asRecruiter
                  ? "Post multiple open jobs · multi-job when live."
                  : "Client · creator · or recruiter — pick your path."}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base text-white">Sign up</CardTitle>
          </CardHeader>
          <CardContent>
            <AuthForm
              mode="signup"
              next={next}
              referralCode={searchParams?.ref}
              defaultRole={defaultRole}
            />
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:text-primary">
            ← Back to directory
          </Link>
        </p>
      </div>
    </div>
  );
}
