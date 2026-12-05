"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileStack, IndianRupee, Percent, AlertTriangle, Bell, ChevronRight, Inbox, Clock, UserCheck, Wallet } from "lucide-react";
import { useAdmin, useDues } from "@/components/admin";
import { useMyNotifications } from "@/components/notifs";
import { BarChart, DataTable } from "@/components/charts";
import { Card, Chips, Screen, SectionTitle, Stat, inrShort } from "@/components/ui";
import { DAY, isDelayed, monthKey, referralTotalsOf } from "@/lib/store/selectors";
import { weekOf } from "@/lib/week";

/** Screen 58 – Admin Dashboard */
export default function AdminDashboard() {
  const { db, me, L, can } = useAdmin();
  const dues = useDues();
  const notifs = useMyNotifications();
  const unread = notifs.filter((n) => !n.readBy.includes(me.id)).length;
  const [p, setP] = useState<"week" | "month">("week");
  const now = Date.now();
  const refs = useMemo(() => {
    const w = weekOf(new Date(now)).start.getTime();
    return db.referrals.filter((r) => (p === "week" ? r.submittedAt >= w : monthKey(r.submittedAt) === monthKey(now)));
  }, [db.referrals, p, now]);
  const completed = db.referrals.filter((r) => r.completedAt && r.status !== "cancelled" && (p === "week" ? r.completedAt >= weekOf(new Date(now)).start.getTime() : monthKey(r.completedAt) === monthKey(now)));
  const fees = refs.reduce((a, r) => a + referralTotalsOf(r).serviceFee, 0);
  const commission = completed.reduce((a, r) => a + referralTotalsOf(r).commission, 0);
  const outstanding = dues.reduce((a, d) => a + d.total, 0);
  const overdueCount = dues.filter((d) => d.overdue.length).length;
  const days = Array.from({ length: 14 }, (_, i) => now - (13 - i) * DAY);
  const daily = days.map((d) => db.referrals.filter((r) => new Date(r.submittedAt + 330 * 6e4).toISOString().slice(0, 10) === new Date(d + 330 * 6e4).toISOString().slice(0, 10)).length);
  const attention = [
    { icon: Inbox, label: L("New referrals to review", "समीक्षा हेतु नए रेफ़रल"), n: db.referrals.filter((r) => r.status === "submitted").length, href: "/admin/queue/?view=new", show: can("referrals") },
    { icon: Clock, label: L("Delayed referrals", "देरी वाले रेफ़रल"), n: db.referrals.filter((r) => isDelayed(r)).length, href: "/admin/queue/?view=delayed", show: can("referrals") },
    { icon: Wallet, label: L("Payments to verify", "सत्यापन हेतु भुगतान"), n: db.payments.filter((x) => x.status === "submitted").length, href: "/admin/settlements/verify/", show: can("settlements") },
    { icon: AlertTriangle, label: L("Overdue partners", "बकाया पार्टनर"), n: overdueCount, href: "/admin/settlements/overdue/", show: can("settlements") },
    { icon: UserCheck, label: L("Partner approvals", "पार्टनर अनुमोदन"), n: db.partners.filter((x) => x.status === "pending_review").length, href: "/admin/partners/?f=pending", show: can("partners") },
  ].filter((a) => a.show);
  return (
    <Screen title={<span>{L("Dashboard", "डैशबोर्ड")}</span>} sub={`${L("Hello", "नमस्ते")}, ${me.name.split(" ")[0]}`}
      right={<Link href="/admin/notifications/" aria-label="Notifications" className="relative rounded-full p-2 hover:bg-white/10"><Bell className="size-5" />{unread ? <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold">{Math.min(9, unread)}</span> : null}</Link>}>
      <Chips value={p} onChange={setP} options={[{ value: "week", label: L("This Week", "इस सप्ताह") }, { value: "month", label: L("This Month", "इस माह") }]} />
      <div className="grid grid-cols-2 gap-2">
        <Stat icon={FileStack} label={L("Referrals", "रेफ़रल")} value={refs.length} href="/admin/queue/" testId="kpi-referrals" />
        <Stat icon={IndianRupee} tone="purple" label={L("Service fees", "सेवा शुल्क")} value={inrShort(fees)} />
        <Stat icon={Percent} tone="green" label={L("Partner commission", "पार्टनर कमीशन")} value={inrShort(commission)} sub={`${completed.length} ${L("completed", "पूर्ण")}`} />
        {can("settlements") ? <Stat icon={Wallet} tone="orange" label={L("Outstanding dues", "बकाया राशि")} value={inrShort(outstanding)} href="/admin/settlements/dues/" sub={`${overdueCount} ${L("overdue", "बकाया")}`} testId="kpi-dues" /> : null}
      </div>
      <Card>
        <SectionTitle action={<Link href="/admin/attention/" className="text-xs font-semibold text-blue">{L("View all", "सभी देखें")} ›</Link>}>{L("Needs attention", "ध्यान दें")}</SectionTitle>
        <div className="divide-y divide-line">
          {attention.map((a) => (
            <Link key={a.href} href={a.href} className="flex items-center gap-3 py-2.5 text-sm">
              <a.icon className="size-4 text-blue" /><span className="flex-1">{a.label}</span>
              <span className={`min-w-7 rounded-full px-2 text-center text-xs font-bold ${a.n ? "bg-orange-100 text-warning" : "bg-slate-100 text-muted"}`}>{a.n}</span><ChevronRight className="size-4 text-muted" />
            </Link>
          ))}
        </div>
      </Card>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Referrals – last 14 days", "रेफ़रल – पिछले 14 दिन")}</div>
        <BarChart title="Referrals per day, last 14 days" labels={days.map((d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" }))} series={[{ name: "Referrals", values: daily }]} />
        <DataTable head={["Date", "Referrals"]} rows={days.map((d, i) => [new Date(d).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }), daily[i]])} />
      </Card>
    </Screen>
  );
}
