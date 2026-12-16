"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, Menu, X } from "lucide-react";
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
  {
    href: "/job-board",
    label: "Job Board",
    match: (p: string) => p.startsWith("/job-board"),
  },
];

const creatorLinks = [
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
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [creatorsOpen]);

  const onList = pathname.startsWith("/list");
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

  const menuLinks = (user && isCreator ? creatorLinksSignedIn : creatorLinks);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95">
      <div className="page-shell flex h-12 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-5">
          <Logo size="sm" />
          <nav className="hidden items-center md:flex" aria-label="Main">
            {publicLinks.map((link) => {
              const active = link.match(pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative px-3 py-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors duration-200",
                    active ? "text-foreground" : "text-foreground/55 hover:text-foreground"
                  )}
                >
                  {link.label}
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : "nav-underline"}
                      transition={spring.snappy}
                      className="absolute inset-x-3 bottom-0 h-[2px] bg-primary"
                    />
                  )}
                </Link>
              );
            })}
            {showInbox && (
              <Link
                href="/inbox"
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-3.5 text-[13px] font-semibold",
                  inboxActive ? "text-foreground" : "text-foreground/55 hover:text-foreground"
                )}
              >
                Inbox
                {pending > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center bg-grease px-1 font-mono text-[10px] text-foreground">
                    {pending}
                  </span>
                )}
              </Link>
            )}
            <div className="relative" ref={creatorsRef}>
              <button
                type="button"
                onClick={() => setCreatorsOpen((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 px-3 py-3.5 text-[13px] font-semibold transition-colors",
                  creatorsActive || creatorsOpen ? "text-foreground" : "text-foreground/55 hover:text-foreground"
                )}
                aria-expanded={creatorsOpen}
                aria-haspopup="menu"
              >
                For creators
                <ChevronDown
                  className={cn("h-3.5 w-3.5 opacity-70 transition-transform duration-200", creatorsOpen && "rotate-180")}
                />
              </button>
              <AnimatePresence>
                {creatorsOpen && (
                  <motion.div
                    role="menu"
                    initial={reduce ? false : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: duration.fast, ease: ease.out }}
                    className="absolute left-0 top-full z-50 w-64 border border-border bg-card py-1"
                  >
                    {menuLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        className="flex flex-col px-3 py-2.5 transition-colors hover:bg-foreground/[0.05]"
                        onClick={() => setCreatorsOpen(false)}
                      >
                        <span className="text-sm font-semibold text-foreground">{item.label}</span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/45">{item.desc}</span>
                      </Link>
                    ))}
                    {user && (
                      <>
                        <div className="my-1 border-t border-border" />
                        {clientLinks.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            className="flex flex-col px-3 py-2.5 transition-colors hover:bg-foreground/[0.05]"
                            onClick={() => setCreatorsOpen(false)}
                          >
                            <span className="text-sm font-semibold text-foreground">{item.label}</span>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-foreground/45">{item.desc}</span>
                          </Link>
                        ))}
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          {!hideAuthChrome && (
            <>
              {user ? (
                <UserMenu email={user.email || ""} fullName={profileName} role={profileRole} />
              ) : (
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link href="/login">Sign in</Link>
                </Button>
              )}
              <Button
                asChild
                size="sm"
                variant="outline"
                className={cn(onList && "border-primary text-primary")}
              >
                <Link href="/start">List your work</Link>
              </Button>
            </>
          )}
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center text-foreground/80 transition-transform active:scale-[0.94] md:hidden"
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
            className="border-t border-border bg-background md:hidden"
          >
            <ul className="page-shell flex flex-col py-2">
              <li>
                <Link href="/job-board" className={MENU_ITEM}>Job board</Link>
              </li>
              {showInbox && (
                <li>
                  <Link href="/inbox" className={cn(MENU_ITEM, "flex items-center justify-between")}>
                    Inbox
                    {pending > 0 && (
                      <span className="bg-grease px-1.5 font-mono text-[10px] text-foreground">{pending}</span>
                    )}
                  </Link>
                </li>
              )}
              <li className="mt-2 border-t border-border pt-2">
                <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-foreground/40">For creators</p>
                {menuLinks.map((item) => (
                  <Link key={item.href} href={item.href} className={MENU_ITEM}>
                    {item.label}
                  </Link>
                ))}
                {user &&
                  clientLinks.map((item) => (
                    <Link key={item.href} href={item.href} className={MENU_ITEM}>
                      {item.label}
                    </Link>
                  ))}
              </li>
              {!user && (
                <li className="mt-2 grid grid-cols-2 gap-2 border-t border-border px-1 pt-3">
                  <Button asChild variant="outline"><Link href="/login">Sign in</Link></Button>
                  <Button asChild><Link href="/signup">Sign up</Link></Button>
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

const MENU_ITEM = "block px-3 py-2.5 text-sm font-medium text-foreground/65 hover:bg-foreground/[0.05] hover:text-foreground";
