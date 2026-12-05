"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Bell, ChevronDown, ChevronRight, Clock, CheckCircle2, IndianRupee, CalendarDays, Plus, Users, FileClock, GraduationCap, AlertTriangle, Megaphone } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Card, IconTile, SectionTitle, Stat, inr, Banner } from "@/components/ui";
import { weekOf } from "@/lib/week";
import { monthKey, outstandingFor, referralTotalsOf, runningWeek } from "@/lib/store/selectors";

/** Screen 10 – Partner Home Dashboard */
export default function PartnerHome() {
  const { db, me, partner, refs, L, can } = usePartner();
  const now = Date.now();
  const wk = weekOf(new Date(now));
  const mk = monthKey(now);
  const stats = useMemo(() => {
    const inProgress = refs.filter((r) => ["submitted", "accepted", "in_progress", "needs_action"].includes(r.status)).length;
    const completedWeek = refs.filter((r) => r.completedAt && r.completedAt >= wk.start.getTime() && r.status !== "cancelled").length;
    const commMonth = refs.filter((r) => r.completedAt && monthKey(r.completedAt) === mk && r.status !== "cancelled").reduce((a, r) => a + referralTotalsOf(r).commission, 0);
    const needs = refs.filter((r) => r.status === "needs_action");
    return { inProgress, completedWeek, commMonth, needs };
  }, [refs, wk.start, mk]);
  const out = outstandingFor(db, partner.id, now);
  const running = runningWeek(db, partner.id, now);
  const drafts = db.drafts.filter((d) => d.partnerId === partner.id && !d.training);
  const ann = db.announcements.find((a) => a.effectiveFrom <= now && !a.seenBy.includes(me!.id));
  const hour = new Date(now + 330 * 60000).getUTCHours();
  const greet = hour < 12 ? L("Good morning", "सुप्रभात") : hour < 17 ? L("Good afternoon", "नमस्कार") : L("Good evening", "शुभ संध्या");
  const unread = db.notifications.filter((n) => n.to.partnerId === partner.id && !n.readBy.includes(me!.id)).length;
  const earnings = can("view_earnings");

  return (
    <>
      <header className="bg-navy px-4 pb-5 pt-[calc(env(safe-area-inset-top)+12px)] text-white">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <div className="text-lg font-bold">eMitra <span className="text-xs font-normal opacity-75">Partner</span></div>
          <Link href="/partner/notifications/" aria-label="Notifications" className="relative rounded-full p-2 hover:bg-white/10">
            <Bell className="size-5" />
            {unread ? <span className="absolute right-1 top-1 rounded-full bg-danger px-1 text-[10px] font-bold">{unread}</span> : null}
          </Link>
        </div>
        <div className="mx-auto mt-2 max-w-md">
          <div className="text-sm opacity-80">{greet}, {me!.name.split(" ")[0]}</div>
          <Link href="/partner/profile/" className="flex items-center gap-1 text-xl font-bold">{partner.centreName} <ChevronDown className="size-4" /></Link>
          <div className="text-xs opacity-70">{partner.code} · {partner.city}</div>
        </div>
      </header>
      <main className="mx-auto max-w-md space-y-4 px-4 py-4">
        {ann ? (
          <Link href="/partner/notifications/"><Banner tone="purple" icon={Megaphone}><b>{ann.title}</b> – {ann.message}</Banner></Link>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Stat icon={Clock} tone="blue" label={L("In Progress", "प्रगति में")} value={stats.inProgress} href="/partner/referrals/?f=in_progress" testId="stat-inprogress" />
          <Stat icon={CheckCircle2} tone="green" label={L("Completed this week", "इस सप्ताह पूर्ण")} value={stats.completedWeek} href="/partner/referrals/?f=completed" />
          {earnings ? (
            <>
              <Stat icon={IndianRupee} tone="green" label={L("Commission this month", "इस माह कमीशन")} value={inr(stats.commMonth)} href="/partner/history/month/" testId="stat-commission" />
              <Stat icon={CalendarDays} tone="orange" label={L("Due this week", "इस सप्ताह देय")} value={inr(out.unpaidTotal)} href="/partner/money/" testId="stat-due"
                sub={out.overdue.length ? <span className="font-semibold text-danger">{L("Overdue", "बकाया")}</span> : <span className="text-muted">{L("Running week", "चालू सप्ताह")}: {inr(Math.max(0, running.net))}</span>} />
            </>
          ) : null}
        </div>

        <SectionTitle action={<Link href="/partner/action/" className="text-sm font-medium text-blue">{L("View all", "सभी देखें")} ›</Link>}>{L("Needs your action", "आपकी कार्रवाई ज़रूरी")}</SectionTitle>
        {stats.needs.length || out.overdue.length ? (
          <Link href="/partner/action/" className="card flex items-center gap-3 p-3" data-testid="needs-action">
            <IconTile icon={stats.needs.length ? FileClock : AlertTriangle} tone="orange" size="sm" />
            <div className="flex-1">
              <div className="text-sm font-semibold">{[stats.needs.length ? `${stats.needs.length} ${L(stats.needs.length === 1 ? "case needs action" : "cases need action", "मामलों में कार्रवाई ज़रूरी")}` : "", out.overdue.length ? L("Payment overdue", "भुगतान बकाया") : ""].filter(Boolean).join(" · ")}</div>
              <div className="text-xs text-muted">{stats.needs.length ? L("Upload documents / respond to admin", "दस्तावेज़ अपलोड करें / एडमिन को जवाब दें") : `${inr(out.overdueTotal)} ${L("outstanding – pay now to avoid suspension", "बकाया – निलंबन से बचने के लिए अभी भुगतान करें")}`}</div>
            </div>
            <ChevronRight className="size-4 text-muted" />
          </Link>
        ) : (
          <Card className="text-sm text-muted">{L("All caught up! Nothing needs your action.", "सब ठीक है! कोई कार्रवाई लंबित नहीं।")}</Card>
        )}

        {can("create_referral") ? <Btn block icon={Plus} href="/partner/new/">{L("New Referral", "नया रेफ़रल")}</Btn> : null}

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <Link href="/partner/drafts/" className="card p-3"><FileClock className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Drafts", "ड्राफ़्ट")} ({drafts.length})</div></Link>
          <Link href="/partner/services/" className="card p-3"><Users className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Services", "सेवाएँ")}</div></Link>
          <Link href="/partner/training/" className="card p-3"><GraduationCap className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Training", "प्रशिक्षण")}</div></Link>
        </div>

        <SectionTitle action={<Link href="/partner/referrals/" className="text-sm font-medium text-blue">{L("All", "सभी")} ›</Link>}>{L("Recent referrals", "हाल के रेफ़रल")}</SectionTitle>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {[...refs].sort((a, b) => b.submittedAt - a.submittedAt).slice(0, 3).map((r) => (
            <Link key={r.id} href={`/partner/referral/?id=${r.id}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-canvas">
              <span><b>{r.id}</b> · {r.customer.name}</span>
              <ChevronRight className="size-4 text-muted" />
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
