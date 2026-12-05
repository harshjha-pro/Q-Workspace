"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { FileX } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { staffCan, isDelayed, isActiveCase, outstandingFor, statementsFor } from "@/lib/store/selectors";
import type { Referral, StaffPerm, Partner, User } from "@/lib/store/types";
import { filterGroup } from "@/lib/referral";
import { StatusPill } from "./partner";
import { Empty, NoAccess, Screen, ago, useParam } from "./ui";

/** Admin/staff context with permission and lookup helpers. */
export function useAdmin() {
  const s = useStore();
  const L = useL();
  const partnerOf = (id?: string) => s.db.partners.find((p) => p.id === id);
  const userName = (id?: string) => (id ? (s.db.users.find((u) => u.id === id)?.name ?? (id === "system" ? "System" : id)) : "—");
  const staff = s.db.users.filter((u) => (u.role === "admin_staff" || u.role === "admin_owner") && u.active);
  return { ...s, me: s.me!, L, can: (p: StaffPerm) => staffCan(s.me, p), partnerOf, userName, staff };
}

export function Staff({ p, what, children }: { p: StaffPerm; what: string; children: ReactNode }) {
  const { me } = useStore();
  if (!staffCan(me, p)) return <NoAccess what={what} />;
  return <>{children}</>;
}

export function useAdminReferral() {
  const a = useAdmin();
  const id = useParam("id");
  const r = a.db.referrals.find((x) => x.id === id) ?? null;
  return { ...a, r, id: id ?? "" };
}

export function RefNotFound() {
  return (
    <Screen title="Referral" back="/admin/queue/">
      <Empty icon={FileX} title="Referral not found" />
    </Screen>
  );
}

export type QueueView = "all" | "new" | "needs_docs" | "delayed" | "mine" | "in_progress" | "completed" | "rejected" | "unassigned";

export const VIEWS: { id: QueueView; en: string; hi: string; test: (r: Referral, me: User, now: number) => boolean }[] = [
  { id: "all", en: "All", hi: "सभी", test: (r) => r.status !== "draft" },
  { id: "new", en: "New", hi: "नए", test: (r) => r.status === "submitted" },
  { id: "needs_docs", en: "Needs Documents", hi: "दस्तावेज़ चाहिए", test: (r) => r.status === "needs_action" },
  { id: "delayed", en: "Delayed", hi: "देरी", test: (r, _m, n) => isDelayed(r, n) },
  { id: "mine", en: "Assigned to Me", hi: "मुझे सौंपे गए", test: (r, m) => r.assignedTo === m.id && isActiveCase(r) },
  { id: "unassigned", en: "Unassigned", hi: "असाइन नहीं", test: (r) => !r.assignedTo && isActiveCase(r) },
  { id: "in_progress", en: "In Progress", hi: "प्रगति में", test: (r) => r.status === "in_progress" || r.status === "accepted" },
  { id: "completed", en: "Completed", hi: "पूर्ण", test: (r) => filterGroup(r.status) === "completed" },
  { id: "rejected", en: "Rejected / Cancelled", hi: "अस्वीकृत / रद्द", test: (r) => r.status === "rejected" || r.status === "cancelled" },
];

export function AdminRefRow({ r, selectable, selected, onSelect }: { r: Referral; selectable?: boolean; selected?: boolean; onSelect?: (v: boolean) => void }) {
  const { partnerOf, userName } = useAdmin();
  const p = partnerOf(r.partnerId);
  const body = (
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[15px] font-semibold">{r.id}</span>
        <StatusPill status={r.status} delayed={isDelayed(r) && r.status === "in_progress"} />
      </div>
      <div className="text-sm">{r.customer.name} · <span className="text-muted">{r.vehicleNo}</span></div>
      <div className="truncate text-xs text-muted">{r.lines.map((l) => l.serviceName).join(", ")} · {p?.centreName}</div>
      <div className="mt-0.5 flex justify-between text-[11px] text-muted"><span>{r.assignedTo ? `→ ${userName(r.assignedTo)}` : "Unassigned"}</span><span>{ago(r.submittedAt)}</span></div>
    </div>
  );
  if (selectable)
    return (
      <label className={`flex cursor-pointer gap-3 px-4 py-3 ${selected ? "bg-sky" : ""}`}>
        <input type="checkbox" className="mt-1 size-5 accent-[#0b2a5b]" checked={selected} onChange={(e) => onSelect?.(e.target.checked)} aria-label={`Select ${r.id}`} />
        {body}
      </label>
    );
  return <Link href={`/admin/referral/?id=${r.id}`} className="flex gap-3 px-4 py-3 hover:bg-canvas" data-testid={`aref-${r.id}`}>{body}</Link>;
}

/** Dues per partner (outstanding statements). */
export function useDues() {
  const { db } = useStore();
  return useMemo(() => {
    const now = Date.now();
    return db.partners
      .filter((p) => p.status !== "pending_review")
      .map((p) => {
        const o = outstandingFor(db, p.id, now);
        const all = statementsFor(db, p.id, now);
        return { p, ...o, statements: all };
      });
  }, [db]);
}

export const bucketOf = (days: number) => (days <= 0 ? "Current" : days <= 7 ? "1–7 days" : days <= 30 ? "8–30 days" : "30+ days");
export const BUCKETS = ["Current", "1–7 days", "8–30 days", "30+ days"] as const;

export function PartnerStatusPill({ p }: { p: Partner }) {
  const L = useL();
  const m: Record<Partner["status"], [string, string, "green" | "orange" | "red" | "gray" | "blue"]> = {
    active: ["Active", "सक्रिय", "green"], pending_review: ["Pending review", "समीक्षा लंबित", "orange"], needs_info: ["Needs info", "जानकारी चाहिए", "orange"],
    suspended: ["Suspended", "निलंबित", "red"], deactivated: ["Deactivated", "निष्क्रिय", "gray"],
  };
  const [en, hi, tone] = m[p.status];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${{ green: "bg-emerald-50 text-success", orange: "bg-orange-50 text-warning", red: "bg-red-50 text-danger", gray: "bg-slate-100 text-muted", blue: "bg-sky text-blue" }[tone]}`}>{L(en, hi)}</span>;
}

/** Tab strip of links (sub-navigation inside an admin section). */
export function LinkTabs({ items, active }: { items: { href: string; label: string }[]; active: string }) {
  return (
    <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {items.map((t) => (
        <Link key={t.href} href={t.href} aria-current={active === t.href ? "page" : undefined} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${active === t.href ? "border-navy bg-navy text-white" : "border-line bg-white"}`}>{t.label}</Link>
      ))}
    </nav>
  );
}
