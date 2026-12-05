"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Wallet, Percent, Landmark, Clock, FileText, QrCode, ChevronRight } from "lucide-react";
import { usePartnerMoney, StatementPill } from "@/components/money";
import { Perm } from "@/components/partner";
import { Btn, Card, Chips, KV, Screen, SectionTitle, Stat, inr, inrShort, weekRange, Banner } from "@/components/ui";
import { LineChart } from "@/components/charts";
import { ledgerFor, monthKey } from "@/lib/store/selectors";
import { weekOf, addDays } from "@/lib/week";

/** Screen 35 – Money Dashboard */
function Inner() {
  const { db, partner, all, out, running, L } = usePartnerMoney();
  const [tab, setTab] = useState<"week" | "month" | "year">("week");
  const ledger = useMemo(() => ledgerFor(db, partner.id), [db, partner.id]);
  const now = Date.now();
  const range = useMemo(() => {
    const w = weekOf(new Date(now));
    if (tab === "week") return { from: w.start.getTime(), to: w.end.getTime() };
    if (tab === "month") return { from: ledger.find((e) => monthKey(e.at.getTime()) === monthKey(now))?.at.getTime() ?? now, to: now + 1, key: monthKey(now) };
    return { from: now - 365 * 86400e3, to: now + 1 };
  }, [tab, now, ledger]);
  const inRange = ledger.filter((e) => (tab === "month" ? monthKey(e.at.getTime()) === monthKey(now) : e.at.getTime() >= range.from && e.at.getTime() < range.to));
  const collected = inRange.filter((e) => e.type === "collection").reduce((a, e) => a + e.amount, 0);
  const commission = -inRange.filter((e) => e.type === "commission").reduce((a, e) => a + e.amount, 0);
  const reversals = inRange.filter((e) => e.type === "reversal" || e.type === "adjustment").reduce((a, e) => a + e.amount, 0);
  const chart = useMemo(() => {
    if (tab === "week") {
      const w = weekOf(new Date(now));
      const days = Array.from({ length: 7 }, (_, i) => addDays(w.start, i));
      return { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], values: days.map((d) => ledger.filter((e) => e.type === "collection" && e.at >= d && e.at < addDays(d, 1)).reduce((a, e) => a + e.amount, 0) / 100) };
    }
    const weeks = all.slice(tab === "month" ? -5 : -26);
    return { labels: weeks.map((s) => s.weekKey.slice(5)), values: weeks.map((s) => s.collected / 100) };
  }, [tab, ledger, all, now]);
  const pending = out.open.filter((s) => s.status === "paid_by_partner");
  const due = out.unpaid[0];
  return (
    <Screen title={L("Money & Statement", "पैसा और स्टेटमेंट")}>
      <Chips value={tab} onChange={setTab} options={[{ value: "week", label: L("This Week", "इस सप्ताह") }, { value: "month", label: L("This Month", "इस माह") }, { value: "year", label: L("This Year", "इस वर्ष") }]} />
      <div className="grid grid-cols-3 gap-2">
        <Stat icon={Wallet} tone="blue" label={L("Collected", "प्राप्त")} value={inrShort(collected)} />
        <Stat icon={Percent} tone="green" label={L("Your Commission", "आपका कमीशन")} value={inrShort(commission)} />
        <Stat icon={Landmark} tone="orange" label={L("To Remit", "जमा करनी")} value={inrShort(collected - commission + reversals)} />
      </div>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Collected", "प्राप्त")} {tab === "week" ? L("by day", "दिनवार") : L("by week", "सप्ताहवार")}</div>
        <LineChart title="Collected amount" labels={chart.labels} series={[{ name: L("Collected", "प्राप्त"), values: chart.values }]} format={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
        <div className="mt-3 border-t border-line pt-2">
          <SectionTitle>{L("Breakdown", "विवरण")}</SectionTitle>
          <KV k={L("Collected from customers", "ग्राहकों से प्राप्त")} v={inr(collected)} />
          <KV k={L("Commission kept", "रखा गया कमीशन")} v={`− ${inr(commission)}`} tone="green" />
          {reversals ? <KV k={L("Reversals / adjustments", "रिवर्सल / समायोजन")} v={inr(reversals)} tone="red" /> : null}
        </div>
      </Card>
      {due ? (
        <Card className={due.overdue ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}>
          <div className="flex items-center justify-between"><span className="text-sm">{L("Statement", "स्टेटमेंट")} {weekRange(due.weekStart, due.weekEnd)}</span><StatementPill s={due} /></div>
          <div className="mt-1 text-2xl font-bold" data-testid="money-due">{inr(out.unpaidTotal)}</div>
          <div className="text-xs text-muted">{L("Due by", "देय तिथि")} {new Date(due.dueAt).toLocaleDateString("en-IN")}</div>
          <Btn block className="mt-3" icon={QrCode} href={`/partner/money/pay/?week=${due.weekKey}`}>{L("Pay by UPI", "UPI से भुगतान करें")}</Btn>
        </Card>
      ) : <Banner tone="green">{L("No dues. All statements are paid.", "कोई बकाया नहीं। सभी स्टेटमेंट का भुगतान हो गया है।")}</Banner>}
      {pending.length ? (
        <Link href={`/partner/money/pay/status/?week=${pending[0].weekKey}`} className="card flex items-center gap-3 p-4"><Clock className="size-5 text-blue" /><span className="flex-1 text-sm">{pending.length} {L("payment(s) awaiting admin verification", "भुगतान एडमिन सत्यापन की प्रतीक्षा में")}</span><ChevronRight className="size-4 text-muted" /></Link>
      ) : null}
      <div className="card flex items-center justify-between p-4 text-sm"><span>{L("Running week (not yet billed)", "चालू सप्ताह (अभी बिल नहीं)")}</span><b>{inr(Math.max(0, running.net))}</b></div>
      <div className="grid grid-cols-2 gap-3">
        <Btn variant="outline" icon={FileText} href="/partner/money/statement/">{L("View Statement", "स्टेटमेंट देखें")}</Btn>
        <Btn variant="outline" icon={Landmark} href="/partner/money/history/">{L("History", "इतिहास")}</Btn>
        <Btn variant="outline" icon={Percent} href="/partner/money/commission/">{L("Commission", "कमीशन")}</Btn>
        <Btn variant="outline" icon={Wallet} href="/partner/history/month/">{L("Business", "व्यवसाय")}</Btn>
      </div>
    </Screen>
  );
}

export default function Money() {
  return <Perm p="view_earnings" what="view earnings and settlements"><Inner /></Perm>;
}
