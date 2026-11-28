"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, House, Search, Bookmark, Users, User, Compass } from "lucide-react";
import { cn } from "@/lib/format";
import { usePlayer, useSession, useUI } from "@/lib/store";
import { Logo } from "@/components/ui";

// ---------------------------------------------------------------- Theme + hydration

/** Applies appearance settings to <html> and waits for persisted state before rendering. */
export function AppFrame({ children }: { children: ReactNode }) {
  const theme = useSession((s) => s.settings.theme);
  const textSize = useSession((s) => s.settings.textSize);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.dataset.theme = dark ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#070e1f" : "#f3f6fc");
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
  }, [textSize]);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-bg sm:shadow-[0_0_60px_rgba(14,27,51,0.10)]">
      {ready ? children : <div className="min-h-dvh" />}
    </div>
  );
}

// ---------------------------------------------------------------- Header

function useBack(fallback = "/home") {
  const router = useRouter();
  return () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push(fallback);
  };
}

export function Header({
  title,
  variant = "light",
  back = true,
  backHref,
  actions,
  className,
  sub,
}: {
  title?: ReactNode;
  variant?: "light" | "dark" | "plain";
  back?: boolean;
  backHref?: string;
  actions?: ReactNode;
  className?: string;
  sub?: ReactNode;
}) {
  const goBack = useBack(backHref);
  const dark = variant === "dark";
  return (
    <header
      className={cn(
        "pt-safe sticky top-0 z-30",
        dark ? "bg-navy text-on-navy" : variant === "plain" ? "bg-bg/90 backdrop-blur" : "bg-surface/95 backdrop-blur border-b border-border/60",
        className,
      )}
    >
      <div className="flex h-14 items-center gap-1 px-2">
        <div className="flex w-[5.5rem] shrink-0 items-center">
          {back && (
            <button type="button" onClick={goBack} aria-label="Back" className={cn("inline-flex h-10 w-10 items-center justify-center rounded-full", dark ? "hover:bg-white/10" : "hover:bg-surface-3")}>
              {dark ? <ArrowLeft className="h-5.5 w-5.5" /> : <ChevronLeft className="h-6 w-6" />}
            </button>
          )}
        </div>
        <h1 className="min-w-0 flex-1 truncate text-center text-[1.05rem] font-bold">{title}</h1>
        <div className="flex w-[5.5rem] shrink-0 items-center justify-end">{actions}</div>
      </div>
      {sub}
    </header>
  );
}

/** Top bar with the logo, used on tab roots (Home, Explore, Community). */
export function BrandBar({ actions, dark }: { actions?: ReactNode; dark?: boolean }) {
  return (
    <header className={cn("pt-safe sticky top-0 z-30", dark ? "bg-navy" : "bg-bg/90 backdrop-blur")}>
      <div className="flex h-14 items-center justify-between px-5">
        <Link href="/home" aria-label="Podwiser home">
          <Logo size="md" onDark={dark} />
        </Link>
        <div className="flex items-center gap-1">{actions}</div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- Tab bar

type TabKey = "home" | "explore" | "myspace" | "community" | "profile";
const TABS: { key: TabKey; href: string; label: string; icon: typeof House }[] = [
  { key: "home", href: "/home", label: "Home", icon: House },
  { key: "explore", href: "/explore", label: "Explore", icon: Compass },
  { key: "myspace", href: "/my-space", label: "My Space", icon: Bookmark },
  { key: "community", href: "/community", label: "Community", icon: Users },
  { key: "profile", href: "/profile", label: "Profile", icon: User },
];

function tabFor(path: string): TabKey | null {
  if (path.startsWith("/home")) return "home";
  if (path.startsWith("/explore") || path.startsWith("/search")) return "explore";
  if (path.startsWith("/my-space")) return "myspace";
  if (path.startsWith("/community") || path.startsWith("/u/")) return "community";
  if (path.startsWith("/profile") || path.startsWith("/settings")) return "profile";
  return null; // episode, people, channel, notifications: keep the tab you came from
}

export function TabBar() {
  const path = usePathname();
  const lastTab = useUI((s) => s.lastTab);
  const setLastTab = useUI((s) => s.setLastTab);
  const own = tabFor(path);
  useEffect(() => {
    if (own) setLastTab(own);
  }, [own, setLastTab]);
  const active = own ?? lastTab;

  return (
    <nav aria-label="Main" className="pb-safe fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-border bg-surface/95 backdrop-blur">
      <ul className="grid h-16 grid-cols-5">
        {TABS.map(({ key, href, label, icon: I }) => {
          const on = key === active;
          return (
            <li key={key}>
              <Link href={href} aria-current={on ? "page" : undefined} className={cn("flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition", on ? "text-brand" : "text-muted")}>
                <I className={cn("h-[1.4rem] w-[1.4rem]", on && "fill-brand/15")} strokeWidth={on ? 2.4 : 2} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// ---------------------------------------------------------------- Page

/** Standard page: reserves room for the tab bar and the docked mini-player. */
export function Page({ children, className, tabs = true }: { children: ReactNode; className?: string; tabs?: boolean }) {
  const hasPlayer = usePlayer((s) => !!s.episodeId);
  return (
    <main className={cn(tabs ? (hasPlayer ? "pb-40" : "pb-24") : hasPlayer ? "pb-24" : "pb-8", className)}>
      {children}
    </main>
  );
}

export function SearchLink({ placeholder = "Search for topics, guests...", className }: { placeholder?: string; className?: string }) {
  return (
    <Link href="/search" className={cn("flex h-12 items-center gap-3 rounded-full border border-border bg-surface px-4 text-subtle shadow-[var(--shadow-card)]", className)}>
      <Search className="h-5 w-5" />
      <span className="truncate">{placeholder}</span>
    </Link>
  );
}
