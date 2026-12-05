"use client";

import Link from "next/link";
import { useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAnalytics, FilterBar, AnalyticsNav } from "@/components/analytics";
import { HBars, DataTable } from "@/components/charts";
import { Card, Chips, Screen, inr } from "@/components/ui";
import { referralTotalsOf } from "@/lib/store/selectors";

/** Screen 106 – Top Partners (ranked performance and growth) */
export default function TopPartners() {
  const { db, refs, from, to, L } = useAnalytics();
  const [by, setBy] = useState<"referrals" | "fees" | "growth">("referrals");
  const span = to - from;
  const prev = db.referrals.filter((r) => r.submittedAt >= from - span && r.submittedAt < from);
  const rows = db.partners.map((p) => {
    const mine = refs.filter((r) => r.partnerId === p.id);
    const before = prev.filter((r) => r.partnerId === p.id).length;
    return { p, n: mine.length, fees: mine.reduce((a, r) => a + referralTotalsOf(r).serviceFee, 0), done: mine.filter((r) => r.completedAt).length, growth: before ? Math.round(((mine.length - before) / before) * 100) : mine.length ? 100 : 0 };
  }).filter((r) => r.n).sort((a, b) => (by === "referrals" ? b.n - a.n : by === "fees" ? b.fees - a.fees : b.growth - a.growth));
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Top Partners", "शीर्ष पार्टनर")} back="/admin/analytics/">
        <AnalyticsNav active="/admin/analytics/partners/" />
        <FilterBar />
        <Chips value={by} onChange={setBy} options={[{ value: "referrals", label: L("By referrals", "रेफ़रल से") }, { value: "fees", label: L("By fees", "शुल्क से") }, { value: "growth", label: L("By growth", "वृद्धि से") }]} />
        <Card><HBars items={rows.slice(0, 8).map((r) => ({ label: r.p.centreName, value: by === "fees" ? r.fees : by === "growth" ? Math.max(0, r.growth) : r.n }))} format={(v) => (by === "fees" ? inr(v) : by === "growth" ? `${v}%` : String(v))} /></Card>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {rows.map((r, i) => (
            <Link key={r.p.id} href={`/admin/partner/performance/?id=${r.p.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-canvas">
              <span className="w-5 text-center font-bold text-muted">{i + 1}</span>
              <div className="min-w-0 flex-1"><div className="truncate font-semibold">{r.p.centreName}</div><div className="text-xs text-muted">{r.n} {L("referrals", "रेफ़रल")} · {r.done} {L("completed", "पूर्ण")} · {inr(r.fees)}</div></div>
              <span className={`flex items-center gap-0.5 text-xs font-semibold ${r.growth >= 0 ? "text-success" : "text-danger"}`}>{r.growth >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}{r.growth}%</span>
            </Link>
          ))}
        </div>
        <DataTable head={["Partner", "Referrals", "Completed", "Fees (₹)", "Growth %"]} rows={rows.map((r) => [r.p.centreName, r.n, r.done, r.fees / 100, r.growth])} />
      </Screen>
    </Staff>
  );
}
