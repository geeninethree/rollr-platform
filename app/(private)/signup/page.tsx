import Link from "next/link";
import { PLAN_COPY } from "@/lib/plans";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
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
    <div className="editorial-shell">
      <div className="mx-auto flex max-w-[560px] flex-col gap-6 py-12 sm:py-16">
        <div className="border-b border-line pb-6">
          <div>
            <h1 className="editorial-title">
              {asCreator
                ? "Sign up as creator"
                : asRecruiter
                  ? "Sign up as recruiter"
                  : "Create your account"}
            </h1>
            <p className="mt-3 text-muted-foreground">
              {asCreator
                ? PLAN_COPY.long
                : asRecruiter
                  ? "Post multiple open jobs · multi-job when live."
                  : "Client · creator · or recruiter — pick your path."}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-card p-5 sm:p-8">
            <AuthForm
              mode="signup"
              next={next}
              referralCode={searchParams?.ref}
              defaultRole={defaultRole}
            />
        </div>

        <p className="text-sm text-muted-foreground">
          <Link href="/" className="inline-flex min-h-11 items-center hover:text-primary">
            ← Back to directory
          </Link>
        </p>
      </div>
    </div>
  );
}
