"use client";

import { Suspense, useMemo } from "react";
import { Staff, useDues } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { BarChart, LineChart, DataTable } from "@/components/charts";
import { rupeeAxis } from "@/components/history";
import { Card, Screen, Stat, inr } from "@/components/ui";
import { lastMonths, monthLabel, monthStats } from "@/lib/store/selectors";

/** Screen 73 – Partner Performance */
function Inner() {
  const { db, p, L } = useAdminPartner();
  const dues = useDues();
  const refs = useMemo(() => (p ? db.referrals.filter((r) => r.partnerId === p.id) : []), [db.referrals, p]);
  if (!p) return <PartnerNotFound />;
  const months = lastMonths(6);
  const st = months.map((k) => monthStats(refs, k));
  const labels = months.map((k) => monthLabel(k));
  const d = dues.find((x) => x.p.id === p.id);
  const decided = refs.filter((r) => r.completedAt || r.status === "rejected").length;
  const completionRate = decided ? Math.round((refs.filter((r) => r.completedAt && r.status !== "cancelled").length / decided) * 100) : 0;
  const outTrend = (d?.statements ?? []).slice(-8);
  return (
    <Screen title={L("Performance", "प्रदर्शन")} back={`/admin/partner/?id=${p.id}`} sub={p.centreName}>
      <div className="grid grid-cols-2 gap-2">
        <Stat label={L("Referrals (6 mo)", "रेफ़रल (6 माह)")} value={st.reduce((a, x) => a + x.referrals, 0)} />
        <Stat tone="green" label={L("Completion rate", "पूर्णता दर")} value={`${completionRate}%`} />
        <Stat tone="purple" label={L("Commission (6 mo)", "कमीशन (6 माह)")} value={inr(st.reduce((a, x) => a + x.commission, 0))} />
        <Stat tone="orange" label={L("Outstanding dues", "बकाया राशि")} value={inr(d?.total ?? 0)} />
      </div>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Referral volume vs completed", "रेफ़रल बनाम पूर्ण")}</div>
        <BarChart title="Referrals and completed per month" labels={labels} series={[{ name: L("Referrals", "रेफ़रल"), values: st.map((x) => x.referrals) }, { name: L("Completed", "पूर्ण"), values: st.map((x) => x.completed) }]} />
        <DataTable head={["Month", "Referrals", "Completed", "Rejected"]} rows={months.map((k, i) => [monthLabel(k, "long"), st[i].referrals, st[i].completed, st[i].rejected])} />
      </Card>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Commission earned per month", "माहवार कमीशन")}</div>
        <LineChart title="Commission per month" labels={labels} series={[{ name: L("Commission", "कमीशन"), values: st.map((x) => x.commission / 100) }]} format={rupeeAxis} />
      </Card>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Weekly net due (last 8 statements)", "साप्ताहिक देय (पिछले 8)")}</div>
        <BarChart title="Net due per weekly statement" labels={outTrend.map((s) => s.weekKey.slice(5))} series={[{ name: L("Net due", "देय"), values: outTrend.map((s) => Math.max(0, s.net) / 100) }]} format={rupeeAxis} />
        <DataTable head={["Week", "Net (₹)", "Status"]} rows={outTrend.map((s) => [s.weekKey, s.net / 100, s.status])} />
      </Card>
    </Screen>
  );
}

export default function Performance() {
  return <Staff p="partners" what="partner performance"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
