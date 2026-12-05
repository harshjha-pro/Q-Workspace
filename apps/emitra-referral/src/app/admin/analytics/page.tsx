"use client";

import { FileStack, CheckCircle2, IndianRupee, Percent, Clock, Wallet } from "lucide-react";
import { Staff, useDues } from "@/components/admin";
import { useAnalytics, FilterBar, AnalyticsNav } from "@/components/analytics";
import { LineChart, DataTable } from "@/components/charts";
import { Card, Screen, Stat, inrShort } from "@/components/ui";
import { DAY, isDelayed, referralTotalsOf } from "@/lib/store/selectors";

/** Screen 103 – Admin Analytics Dashboard (overall KPIs) */
export default function Analytics() {
  const { refs, L, from, to } = useAnalytics();
  const dues = useDues();
  const done = refs.filter((r) => r.completedAt && r.status !== "cancelled");
  const decided = refs.filter((r) => r.completedAt || r.status === "rejected").length;
  const fees = refs.reduce((a, r) => a + referralTotalsOf(r).serviceFee, 0);
  const comm = done.reduce((a, r) => a + referralTotalsOf(r).commission, 0);
  const tat = done.length ? done.reduce((a, r) => a + (r.completedAt! - r.submittedAt), 0) / done.length / DAY : 0;
  const weeks = Math.max(1, Math.ceil((to - from) / (7 * DAY)));
  const labels: string[] = [], vRefs: number[] = [], vDone: number[] = [];
  for (let i = 0; i < Math.min(weeks, 26); i++) {
    const s = to - (Math.min(weeks, 26) - i) * 7 * DAY;
    labels.push(new Date(s + 7 * DAY).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }));
    vRefs.push(refs.filter((r) => r.submittedAt >= s && r.submittedAt < s + 7 * DAY).length);
    vDone.push(done.filter((r) => r.completedAt! >= s && r.completedAt! < s + 7 * DAY).length);
  }
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Analytics", "विश्लेषण")} back="/admin/more/">
        <AnalyticsNav active="/admin/analytics/" />
        <FilterBar />
        <div className="grid grid-cols-2 gap-2">
          <Stat icon={FileStack} label={L("Referrals", "रेफ़रल")} value={refs.length} testId="an-referrals" />
          <Stat icon={CheckCircle2} tone="green" label={L("Completion rate", "पूर्णता दर")} value={`${decided ? Math.round((done.length / decided) * 100) : 0}%`} />
          <Stat icon={IndianRupee} tone="purple" label={L("Service fees", "सेवा शुल्क")} value={inrShort(fees)} />
          <Stat icon={Percent} tone="orange" label={L("Partner commission", "पार्टनर कमीशन")} value={inrShort(comm)} />
          <Stat icon={Clock} tone="blue" label={L("Avg. turnaround", "औसत समय")} value={`${tat.toFixed(1)} ${L("days", "दिन")}`} sub={`${refs.filter((r) => isDelayed(r)).length} ${L("delayed now", "अभी देरी")}`} />
          <Stat icon={Wallet} tone="red" label={L("Outstanding dues", "बकाया")} value={inrShort(dues.reduce((a, d) => a + d.total, 0))} />
        </div>
        <Card>
          <div className="mb-1 text-sm font-semibold">{L("Weekly referrals vs completed", "साप्ताहिक रेफ़रल बनाम पूर्ण")}</div>
          <LineChart title="Weekly referrals and completions" labels={labels} series={[{ name: L("Referrals", "रेफ़रल"), values: vRefs }, { name: L("Completed", "पूर्ण"), values: vDone }]} />
          <DataTable head={["Week ending", "Referrals", "Completed"]} rows={labels.map((l, i) => [l, vRefs[i], vDone[i]])} />
        </Card>
      </Screen>
    </Staff>
  );
}
