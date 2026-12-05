"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home, ListChecks, PlusCircle, Wallet, User,
  LayoutDashboard, Inbox, Landmark, Search, Menu, type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import type { Dict } from "@/lib/i18n/dict";

type Item = { href: string; key: keyof Dict["nav"]; icon: LucideIcon; primary?: boolean };

const PARTNER: Item[] = [
  { href: "/partner", key: "home", icon: Home },
  { href: "/partner/referrals", key: "referrals", icon: ListChecks },
  { href: "/partner/new", key: "new", icon: PlusCircle, primary: true },
  { href: "/partner/money", key: "money", icon: Wallet },
  { href: "/partner/profile", key: "profile", icon: User },
];

const ADMIN: Item[] = [
  { href: "/admin", key: "dashboard", icon: LayoutDashboard },
  { href: "/admin/queue", key: "queue", icon: Inbox },
  { href: "/admin/settlements", key: "settlements", icon: Landmark },
  { href: "/admin/search", key: "search", icon: Search },
  { href: "/admin/more", key: "more", icon: Menu },
];

export function BottomNav({ area }: { area: "partner" | "admin" }) {
  const { t } = useI18n();
  const path = usePathname();
  const items = area === "partner" ? PARTNER : ADMIN;
  const root = `/${area}`;
  const isActive = (href: string) => (href === root ? path === root : path === href || path.startsWith(href + "/"));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ href, key, icon: Icon, primary }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
                  active ? "font-semibold text-brand" : "text-muted"
                }`}
              >
                <Icon aria-hidden className={primary ? "size-7 text-accent" : "size-5"} />
                {t.nav[key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
