"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Staff } from "@/components/admin";
import { useAnalytics, FilterBar, AnalyticsNav } from "@/components/analytics";
import { BarChart, DataTable } from "@/components/charts";
import { Card, Screen, Select, ago } from "@/components/ui";
import { DAY, isDelayed } from "@/lib/store/selectors";
import { useState } from "react";

/** Screen 108 – Stage Turnaround Analytics (time per stage, delayed referrals) */
export default function Turnaround() {
  const { db, refs, L, partnerOf } = useAnalytics();
  const [svcId, setSvcId] = useState(db.services[0]?.id ?? "");
  const svc = db.services.find((s) => s.id === svcId);
  const stats = useMemo(() => {
    if (!svc) return [];
    const sums = svc.stages.map(() => ({ t: 0, n: 0 }));
    for (const r of refs.filter((x) => x.lines[0].serviceId === svcId)) {
      const ev = r.stageHistory.filter((h) => h.stageIndex != null).sort((a, b) => a.at - b.at);
      for (let i = 0; i < ev.length; i++) {
        const end = ev[i + 1]?.at ?? r.completedAt ?? (r.status === "in_progress" ? Date.now() : undefined);
        if (end == null) continue;
        const k = ev[i].stageIndex!;
        if (!sums[k]) continue;
        sums[k].t += end - ev[i].at;
        sums[k].n++;
      }
    }
    return svc.stages.map((s, i) => ({ name: s.name, days: sums[i].n ? sums[i].t / sums[i].n / DAY : 0, n: sums[i].n }));
  }, [refs, svc, svcId]);
  const delayed = refs.filter((r) => isDelayed(r)).sort((a, b) => a.expectedAt - b.expectedAt);
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Stage Turnaround", "चरण समय")} back="/admin/analytics/">
        <AnalyticsNav active="/admin/analytics/turnaround/" />
        <FilterBar />
        <Select aria-label="Service" value={svcId} onChange={(e) => setSvcId(e.target.value)} options={db.services.map((s) => ({ value: s.id, label: s.nameEn }))} />
        <Card>
          <div className="mb-1 text-sm font-semibold">{L("Average days spent at each stage", "हर चरण पर औसत दिन")}</div>
          <BarChart title="Average days per stage" labels={stats.map((s) => s.name.split(" ")[0])} series={[{ name: L("Avg days", "औसत दिन"), values: stats.map((s) => Math.round(s.days * 10) / 10) }]} format={(v) => `${v}d`} />
          <DataTable head={["Stage", "Avg days", "Samples"]} rows={stats.map((s) => [s.name, s.days.toFixed(1), s.n])} />
        </Card>
        <Card>
          <div className="mb-2 text-sm font-semibold">{L("Delayed referrals", "देरी वाले रेफ़रल")} ({delayed.length})</div>
          {delayed.slice(0, 15).map((r) => <Link key={r.id} href={`/admin/referral/?id=${r.id}`} className="flex justify-between border-b border-line py-2 text-sm last:border-0"><span>{r.id} · {partnerOf(r.partnerId)?.centreName}</span><span className="text-xs text-danger">{L("due", "देय")} {ago(r.expectedAt)}</span></Link>)}
        </Card>
      </Screen>
    </Staff>
  );
}
