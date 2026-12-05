"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Home, ListChecks, PlusCircle, Wallet, User, LayoutDashboard, Inbox, Landmark, Search, Menu, WifiOff, type LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { isAdminRole, isPartnerRole } from "@/lib/store/selectors";

export const strip = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

type Item = { href: string; en: string; hi: string; icon: LucideIcon; primary?: boolean };
const PARTNER: Item[] = [
  { href: "/partner", en: "Home", hi: "होम", icon: Home },
  { href: "/partner/referrals", en: "Referrals", hi: "रेफ़रल", icon: ListChecks },
  { href: "/partner/new", en: "New", hi: "नया", icon: PlusCircle, primary: true },
  { href: "/partner/money", en: "Money", hi: "पैसा", icon: Wallet },
  { href: "/partner/profile", en: "Profile", hi: "प्रोफ़ाइल", icon: User },
];
const ADMIN: Item[] = [
  { href: "/admin", en: "Dashboard", hi: "डैशबोर्ड", icon: LayoutDashboard },
  { href: "/admin/queue", en: "Queue", hi: "कतार", icon: Inbox },
  { href: "/admin/settlements", en: "Settlements", hi: "सेटलमेंट", icon: Landmark },
  { href: "/admin/search", en: "Search", hi: "खोजें", icon: Search },
  { href: "/admin/more", en: "More", hi: "और", icon: Menu },
];

export function BottomNav({ area }: { area: "partner" | "admin" }) {
  const L = useL();
  const path = strip(usePathname());
  const items = area === "partner" ? PARTNER : ADMIN;
  const root = `/${area}`;
  const active = (href: string) => {
    if (href === root) return path === root;
    if (href === "/partner/new") return path.startsWith("/partner/new");
    if (href === "/partner/referrals") return path.startsWith("/partner/referral");
    if (href === "/admin/queue") return path.startsWith("/admin/queue") || path.startsWith("/admin/referral");
    return path === href || path.startsWith(href + "/");
  };
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] no-print">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ href, en, hi, icon: Icon, primary }) => {
          const on = active(href);
          return (
            <li key={href}>
              <Link href={`${href}/`} aria-current={on ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] ${on ? "font-semibold text-navy" : "text-muted"}`}>
                {primary ? (
                  <span className="-mt-5 flex size-12 items-center justify-center rounded-full bg-green text-white shadow-lg ring-4 ring-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                ) : (
                  <Icon className={`size-5 ${on ? "text-navy" : ""}`} aria-hidden />
                )}
                {L(en, hi)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function OnlineBanner() {
  const L = useL();
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const u = () => setOnline(navigator.onLine);
    u();
    window.addEventListener("online", u);
    window.addEventListener("offline", u);
    return () => {
      window.removeEventListener("online", u);
      window.removeEventListener("offline", u);
    };
  }, []);
  if (online) return null;
  return (
    <Link href="/partner/outbox/" role="status" className="flex items-center justify-center gap-2 bg-warning px-4 py-2 text-center text-sm text-white">
      <WifiOff className="size-4" /> {L("You are offline – changes are saved on this phone", "आप ऑफ़लाइन हैं – बदलाव इस फ़ोन पर सहेजे गए हैं")}
    </Link>
  );
}

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const u = () => setOnline(navigator.onLine);
    u();
    window.addEventListener("online", u);
    window.addEventListener("offline", u);
    return () => {
      window.removeEventListener("online", u);
      window.removeEventListener("offline", u);
    };
  }, []);
  return online;
}

/** Route guard: session, role, account status and app lock. */
export function Gate({ area, children }: { area: "partner" | "admin"; children: ReactNode }) {
  const { me, partner, prefs, unlocked } = useStore();
  const router = useRouter();
  const path = usePathname();
  let redirect: string | null = null;
  if (!me) redirect = "/welcome/";
  else if (!me.active) redirect = "/suspended/";
  else if (area === "partner" && !isPartnerRole(me)) redirect = "/admin/";
  else if (area === "admin" && !isAdminRole(me)) redirect = "/partner/";
  else if (area === "partner" && partner && (partner.status === "pending_review" || partner.status === "needs_info")) redirect = "/onboarding/status/";
  else if (area === "partner" && partner && (partner.status === "suspended" || partner.status === "deactivated")) redirect = "/suspended/";
  else if (prefs.appLock && prefs.pinHash && !unlocked) redirect = `/lock/?next=${encodeURIComponent(path + (typeof location !== "undefined" ? location.search : ""))}`;
  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);
  if (redirect) return null;
  return <>{children}</>;
}

export function AreaLayout({ area, children }: { area: "partner" | "admin"; children: ReactNode }) {
  return (
    <div className="min-h-dvh pb-20">
      <Suspense fallback={null}>
        <Gate area={area}>
          <OnlineBanner />
          {children}
          <BottomNav area={area} />
        </Gate>
      </Suspense>
    </div>
  );
}
