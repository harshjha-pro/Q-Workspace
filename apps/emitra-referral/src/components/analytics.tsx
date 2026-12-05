"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useAdmin, LinkTabs } from "./admin";
import { DAY } from "@/lib/store/selectors";
import { filterGroup } from "@/lib/referral";

export interface AFilters { range: "30" | "90" | "180" | "365" | "custom"; from?: string; to?: string; partnerId?: string; serviceId?: string; staffId?: string; status?: "" | "in_progress" | "needs_action" | "completed" | "rejected" }
const KEY = "emr.afilters";
const DEFAULT: AFilters = { range: "90" };
const subs = new Set<() => void>();
let cache: { raw: string | null; val: AFilters } = { raw: null, val: DEFAULT };
function read(): AFilters {
  const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, val: raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT };
  return cache.val;
}
export function setFilters(f: AFilters) {
  localStorage.setItem(KEY, JSON.stringify(f));
  subs.forEach((s) => s());
}
export function useFilters() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, read, () => DEFAULT);
}

export function rangeOf(f: AFilters, now = Date.now()) {
  if (f.range === "custom" && f.from && f.to) return { from: new Date(`${f.from}T00:00:00+05:30`).getTime(), to: new Date(`${f.to}T23:59:59+05:30`).getTime() };
  const days = f.range === "custom" ? 90 : Number(f.range);
  return { from: now - days * DAY, to: now };
}

/** Referrals matching the shared analytics filters (screen 110). */
export function useAnalytics() {
  const a = useAdmin();
  const f = useFilters();
  const { from, to } = rangeOf(f);
  const refs = useMemo(() => a.db.referrals.filter((r) =>
    r.submittedAt >= from && r.submittedAt <= to &&
    (!f.partnerId || r.partnerId === f.partnerId) &&
    (!f.serviceId || r.lines.some((l) => l.serviceId === f.serviceId)) &&
    (!f.staffId || r.assignedTo === f.staffId) &&
    (!f.status || filterGroup(r.status) === f.status)), [a.db.referrals, from, to, f]);
  return { ...a, f, refs, from, to };
}

export function FilterBar() {
  const { db, f, L } = useAnalytics();
  const chips = [
    f.range === "custom" ? `${f.from} → ${f.to}` : `${L("Last", "पिछले")} ${f.range} ${L("days", "दिन")}`,
    f.partnerId && db.partners.find((p) => p.id === f.partnerId)?.centreName,
    f.serviceId && db.services.find((s) => s.id === f.serviceId)?.nameEn,
    f.staffId && db.users.find((u) => u.id === f.staffId)?.name,
    f.status && f.status.replace("_", " "),
  ].filter(Boolean) as string[];
  const any = chips.length > 1;
  return (
    <div className="flex items-center gap-2">
      <Link href="/admin/analytics/filters/" className="flex shrink-0 items-center gap-1 rounded-full border border-navy bg-navy px-3 py-1.5 text-xs font-semibold text-white" data-testid="open-filters"><SlidersHorizontal className="size-3.5" />{L("Filters", "फ़िल्टर")}</Link>
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">{chips.map((c) => <span key={c} className="shrink-0 rounded-full bg-sky px-2.5 py-1 text-xs text-blue">{c}</span>)}</div>
      {any ? <button aria-label="Clear filters" onClick={() => setFilters({ range: f.range, from: f.from, to: f.to })} className="rounded-full p-1 text-muted"><X className="size-4" /></button> : null}
    </div>
  );
}

export function AnalyticsNav({ active }: { active: string }) {
  const { L } = useAdmin();
  return <LinkTabs active={active} items={[
    { href: "/admin/analytics/", label: L("Overview", "सारांश") },
    { href: "/admin/analytics/trends/", label: L("Fees & commission", "शुल्क और कमीशन") },
    { href: "/admin/analytics/referrals/", label: L("Referrals", "रेफ़रल") },
    { href: "/admin/analytics/partners/", label: L("Top partners", "शीर्ष पार्टनर") },
    { href: "/admin/analytics/dues/", label: L("Dues & ageing", "बकाया") },
    { href: "/admin/analytics/turnaround/", label: L("Turnaround", "समय") },
    { href: "/admin/analytics/staff/", label: L("Staff workload", "स्टाफ़ कार्यभार") },
  ]} />;
}
