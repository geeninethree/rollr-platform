import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { Logo } from "@/components/brand/logo";
import { getSessionUser } from "@/lib/auth";
import { humanizeAuthError, safeNextPath } from "@/lib/user-messages";

type PageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export const metadata = {
  title: "Sign in",
  description: "Sign in to ROLLR",
};

export default async function LoginPage({ searchParams: query }: PageProps) {
  const searchParams = await query;
  const user = await getSessionUser();
  const next = safeNextPath(searchParams?.next, "/");
  if (user) redirect(next);

  const errorMsg = searchParams?.error
    ? humanizeAuthError(searchParams.error)
    : null;

  return (
    <div className="editorial-shell min-h-[70vh]">
      <div className="mx-auto grid max-w-5xl gap-6 py-12 lg:grid-cols-[1fr_1fr] lg:gap-12 lg:py-20">
        <div className="flex flex-col items-start gap-5">
          <Logo href="/" />
          <div>
            <h1 className="editorial-title">
              Welcome back
            </h1>
            <p className="mt-3 text-base text-paper-dim">
              Sign in to send enquiries or manage your listing.
            </p>
          </div>
        </div>

        <section aria-label="Sign in" className="min-w-0 border-y border-line bg-card p-5 sm:p-8">
            {errorMsg && (
              <p className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {errorMsg}
              </p>
            )}
            <AuthForm mode="login" next={next} />
            <Link href="/start?resume=1" className="mt-3 flex min-h-12 items-center text-sm text-primary underline">
              Continue with WhatsApp
            </Link>
        </section>

        <p className="text-base text-paper-dim">
          <Link href="/" className="inline-flex min-h-11 items-center hover:text-primary">
            ← Back to directory
          </Link>
        </p>
      </div>
    </div>
  );
}
