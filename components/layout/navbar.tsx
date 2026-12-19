"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { UserMenu } from "@/components/auth/user-menu";
import { Logo } from "@/components/brand/logo";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { duration, ease, spring } from "@/lib/motion";
import { fetchMyInquiries, INQUIRIES_CHANGED } from "@/lib/inquiries";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const publicLinks = [
  {
    href: "/photographers",
    label: "Photographers",
    match: (p: string) => p.startsWith("/photographers"),
  },
  {
    href: "/videographers",
    label: "Videographers",
    match: (p: string) => p.startsWith("/videographers"),
  },
  {
    href: "/editors",
    label: "Editors",
    match: (p: string) => p.startsWith("/editors"),
  },
];

const creatorLinks = [
  { href: "/job-board", label: "Job board", desc: "Browse open jobs" },
  { href: "/list", label: "List your work", desc: `${TRIAL_DAYS} days free, then ${PLAN_COPY.price}` },
  { href: "/studio", label: "Portfolio", desc: "Build your listing" },
  {
    href: "/tools",
    label: "Business kit",
    desc: "Quotes · invoices · rate cards · more (preview free)",
  },
  { href: "/list#business-kit", label: "What’s in the kit", desc: "See tools before signup" },
  { href: "/guides/creators", label: "Creator guide", desc: "List · briefs · after the job" },
  {
    href: "/install",
    label: "Use on phone",
    desc: "Add to Home Screen steps",
  },
];

const creatorLinksSignedIn = [
  { href: "/job-board", label: "Job board", desc: "Browse open jobs" },
  { href: "/studio", label: "Portfolio", desc: "Build your listing" },
  { href: "/tools", label: "Business kit", desc: "Quotes · invoices · more" },
  { href: "/invoices", label: "Invoices", desc: "Bill clients" },
  { href: "/clients", label: "Clients", desc: "Per-client history" },
  { href: "/earnings", label: "Earnings / GST", desc: "Year summary + CSV" },
];

const clientLinks = [
  { href: "/my-briefs", label: "My briefs", desc: "What you sent" },
  { href: "/guides/clients", label: "Client guide", desc: "How hiring works" },
  {
    href: "/install",
    label: "Use on phone",
    desc: "Add to Home Screen steps",
  },
];

const NAV_LABEL = "font-semi-condensed whitespace-nowrap text-sm font-bold uppercase tracking-[0.025em]";
const DESKTOP_ITEM = `relative inline-flex h-full items-center px-3 transition-colors ${NAV_LABEL}`;
const MENU_ITEM = `${NAV_LABEL} flex min-h-11 items-center px-3 text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground aria-[current=page]:text-foreground`;

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [creatorsOpen, setCreatorsOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState<string>("");
  const [profileRole, setProfileRole] = useState<string>("client");
  const creatorsRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;

    async function loadPending() {
      const result = await fetchMyInquiries();
      if (cancelled) return;
      const n = result.items.filter((i) => i.status === "pending").length;
      setPending(n);
    }

    async function loadUser(u: User | null) {
      if (cancelled) return;
      setUser(u);
      if (!u) {
        setProfileName("");
        setProfileRole("client");
        setPending(0);
        return;
      }

      setProfileName(
        (u.user_metadata?.full_name as string) ||
          u.email?.split("@")[0] ||
          "User"
      );
      setProfileRole((u.user_metadata?.role as string) || "client");

      const { data } = await supabase!
        .from("profiles")
        .select("full_name, role")
        .eq("id", u.id)
        .maybeSingle();

      if (!cancelled && data) {
        if (data.full_name) setProfileName(data.full_name);
        if (data.role) setProfileRole(data.role);
      }

      void loadPending();
    }

    supabase.auth.getUser().then(({ data }) => {
      void loadUser(data.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadUser(session?.user ?? null);
    });

    const onInquiries = () => {
      void supabase.auth.getUser().then(({ data }) => {
        if (data.user) void loadPending();
      });
    };
    window.addEventListener(INQUIRIES_CHANGED, onInquiries);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      window.removeEventListener(INQUIRIES_CHANGED, onInquiries);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
    setCreatorsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!creatorsOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (
        creatorsRef.current &&
        !creatorsRef.current.contains(e.target as Node)
      ) {
        setCreatorsOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setCreatorsOpen(false);
      creatorsRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEscape);
    };
  }, [creatorsOpen]);

  const creatorsActive =
    pathname.startsWith("/list") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/tools") ||
    pathname.startsWith("/invoices") ||
    pathname.startsWith("/quotes") ||
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/rate-cards") ||
    pathname.startsWith("/delivery") ||
    pathname.startsWith("/clients") ||
    pathname.startsWith("/earnings");
  const inboxActive = pathname.startsWith("/inbox");
  const isCreator = profileRole === "creator";
  const showInbox = Boolean(user && (isCreator || pending > 0));
  const hideAuthChrome =
    pathname.startsWith("/login") || pathname.startsWith("/signup");

  const menuLinks = isCreator ? creatorLinksSignedIn : creatorLinks;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-background">
      <div className="editorial-shell flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-5">
          <Logo size="sm" className="min-h-11" />
          <nav className="hidden h-16 items-center lg:flex" aria-label="Main">
            {publicLinks.map((link) => {
              const active = link.match(pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    DESKTOP_ITEM,
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : "nav-underline"}
                      transition={spring.snappy}
                      className="absolute bottom-0 left-3 h-0.5 w-7 bg-primary"
                    />
                  )}
                </Link>
              );
            })}
            {!showInbox && (
              <Link href="/my-briefs" aria-current={pathname.startsWith("/my-briefs") ? "page" : undefined} className={cn(DESKTOP_ITEM, "text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground")}>
                My briefs
                {pathname.startsWith("/my-briefs") && <span className="absolute bottom-0 left-3 h-0.5 w-7 bg-primary" />}
              </Link>
            )}
            {showInbox && (
              <Link
                href="/inbox"
                aria-current={inboxActive ? "page" : undefined}
                className={cn(
                  DESKTOP_ITEM,
                  "gap-1.5",
                  inboxActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Inbox
                {inboxActive && <span className="absolute bottom-0 left-3 h-0.5 w-7 bg-primary" />}
                {pending > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center bg-grease px-1 font-mono text-[10px] text-foreground">
                    {pending}
                  </span>
                )}
              </Link>
            )}
            {user && (
              <div className="relative h-full" ref={creatorsRef}>
                <button
                  type="button"
                  onClick={() => setCreatorsOpen((v) => !v)}
                  className={cn(
                    DESKTOP_ITEM,
                    "gap-1",
                    creatorsActive || creatorsOpen ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-expanded={creatorsOpen}
                  aria-controls="creator-nav"
                >
                  For creators
                  {creatorsActive && <span className="absolute bottom-0 left-3 h-0.5 w-7 bg-primary" />}
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 opacity-70 transition-transform duration-200", creatorsOpen && "rotate-180")}
                  />
                </button>
                <AnimatePresence>
                  {creatorsOpen && (
                    <motion.div
                      id="creator-nav"
                      initial={reduce ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: duration.fast, ease: ease.out }}
                      className="absolute right-0 top-full z-50 w-64 rounded-xl border border-line bg-card py-1"
                    >
                      {menuLinks.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="flex min-h-11 flex-col justify-center px-3 py-2.5 transition-colors hover:bg-foreground/[0.05]"
                          onClick={() => setCreatorsOpen(false)}
                        >
                          <span className="text-sm font-semibold text-foreground">{item.label}</span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/45">{item.desc}</span>
                        </Link>
                      ))}
                      <div className="my-1 border-t border-border" />
                      {clientLinks.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="flex min-h-11 flex-col justify-center px-3 py-2.5 transition-colors hover:bg-foreground/[0.05]"
                          onClick={() => setCreatorsOpen(false)}
                        >
                          <span className="text-sm font-semibold text-foreground">{item.label}</span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/45">{item.desc}</span>
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          {!hideAuthChrome && (user ? (
            <UserMenu email={user.email || ""} fullName={profileName} role={profileRole} />
          ) : (
            <Button asChild variant="ghost" size="sm" className={cn(NAV_LABEL, "hidden min-h-11 sm:inline-flex")}>
              <Link href="/login">Sign in</Link>
            </Button>
          ))}
          {!user && (
            <Button asChild className={cn(NAV_LABEL, "min-h-11", open && "hidden lg:inline-flex")}>
              <Link href="/list" aria-current={pathname === "/list" ? "page" : undefined}>
                List your work <ArrowUpRight aria-hidden />
              </Link>
            </Button>
          )}
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center text-foreground/80 transition-transform active:scale-[0.94] lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: duration.fast, ease: ease.out }}
            className="border-t border-border bg-background lg:hidden"
          >
            <ul className="editorial-shell flex max-h-[calc(100svh-8.5rem)] flex-col overflow-y-auto py-2">
              {!showInbox && (
                <li>
                  <Link href="/my-briefs" aria-current={pathname.startsWith("/my-briefs") ? "page" : undefined} className={cn(MENU_ITEM, "relative")}>
                    My briefs
                    {pathname.startsWith("/my-briefs") && <span className="absolute bottom-0 left-3 h-0.5 w-7 bg-primary" />}
                  </Link>
                </li>
              )}
              {showInbox && (
                <li>
                  <Link href="/inbox" aria-current={inboxActive ? "page" : undefined} className={cn(MENU_ITEM, "justify-between")}>
                    Inbox
                    {pending > 0 && (
                      <span className="bg-grease px-1.5 font-mono text-[10px] text-foreground">{pending}</span>
                    )}
                  </Link>
                </li>
              )}
              {user && (
                <li className="mt-2 border-t border-border pt-2">
                  <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-foreground/40">For creators</p>
                  {menuLinks.map((item) => (
                    <Link key={item.href} href={item.href} className={MENU_ITEM}>
                      {item.label}
                    </Link>
                  ))}
                  {clientLinks.map((item) => (
                      <Link key={item.href} href={item.href} className={MENU_ITEM}>
                        {item.label}
                      </Link>
                    ))}
                </li>
              )}
              {!user && (
                <li className="mt-2 grid grid-cols-2 gap-2 border-t border-border px-1 pb-1 pt-3">
                  <Button asChild className={cn(NAV_LABEL, "col-span-2 min-h-11")}>
                    <Link href="/list" aria-current={pathname === "/list" ? "page" : undefined} onClick={() => setOpen(false)}>
                      List your work <ArrowUpRight aria-hidden />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className={cn(NAV_LABEL, "min-h-11")}><Link href="/login" onClick={() => setOpen(false)}>Sign in</Link></Button>
                  <Button asChild variant="outline" className={cn(NAV_LABEL, "min-h-11")}><Link href="/signup" onClick={() => setOpen(false)}>Sign up</Link></Button>
                </li>
              )}
              {user && (
                <li className="mt-2 border-t border-border px-3 pt-2 text-sm text-foreground/45">{profileName}</li>
              )}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
