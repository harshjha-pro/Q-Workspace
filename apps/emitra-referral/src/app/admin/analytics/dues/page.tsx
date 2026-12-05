"use client";

import { useAdmin, useDues, Staff, bucketOf, BUCKETS } from "@/components/admin";
import { AnalyticsNav } from "@/components/analytics";
import { BarChart, HBars, DataTable } from "@/components/charts";
import { rupeeAxis } from "@/components/history";
import { Card, Screen, inr } from "@/components/ui";

/** Screen 107 – Dues & Ageing Analytics */
export default function DuesAnalytics() {
  const { L } = useAdmin();
  const dues = useDues().filter((d) => d.total > 0);
  const byBucket = BUCKETS.map((b) => dues.filter((d) => bucketOf(d.maxDaysOverdue) === b).reduce((a, d) => a + d.total, 0));
  const top = [...dues].sort((a, b) => b.total - a.total).slice(0, 10);
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Dues & Ageing", "बकाया और आयु")} back="/admin/analytics/">
        <AnalyticsNav active="/admin/analytics/dues/" />
        <Card>
          <div className="text-sm text-muted">{L("Total outstanding", "कुल बकाया")}</div>
          <div className="text-2xl font-bold">{inr(dues.reduce((a, d) => a + d.total, 0))}</div>
          <BarChart title="Outstanding dues by age bucket" labels={[...BUCKETS]} series={[{ name: L("Outstanding", "बकाया"), values: byBucket.map((v) => v / 100) }]} format={rupeeAxis} />
          <DataTable head={["Age bucket", "Outstanding (₹)", "Partners"]} rows={BUCKETS.map((b, i) => [b, byBucket[i] / 100, dues.filter((d) => bucketOf(d.maxDaysOverdue) === b).length])} />
        </Card>
        <Card>
          <div className="mb-3 text-sm font-semibold">{L("By partner", "पार्टनर अनुसार")}</div>
          <HBars items={top.map((d) => ({ label: d.p.centreName, value: d.total, sub: `${bucketOf(d.maxDaysOverdue)} · ${d.open.length} ${L("statement(s)", "स्टेटमेंट")}` }))} format={(v) => inr(v)} />
        </Card>
      </Screen>
    </Staff>
  );
}
