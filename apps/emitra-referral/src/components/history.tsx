"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useL } from "@/lib/i18n/LanguageProvider";
import { strip } from "./shell";

const TABS = [
  { href: "/partner/history/month", en: "Month", hi: "माह" },
  { href: "/partner/history/year", en: "Year", hi: "वर्ष" },
  { href: "/partner/history/services", en: "Services", hi: "सेवाएँ" },
  { href: "/partner/history/status", en: "Status", hi: "स्थिति" },
  { href: "/partner/history/settlements", en: "Settlements", hi: "सेटलमेंट" },
];

/** Sub-navigation shared by business history screens 44–48. */
export function HistoryNav() {
  const L = useL();
  const path = strip(usePathname());
  return (
    <nav aria-label="Business history" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Link key={t.href} href={`${t.href}/`} aria-current={on ? "page" : undefined} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${on ? "border-navy bg-navy text-white" : "border-line bg-white text-ink"}`}>
            {L(t.en, t.hi)}
          </Link>
        );
      })}
    </nav>
  );
}

export const rupeeAxis = (v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${Math.round(v)}`);
