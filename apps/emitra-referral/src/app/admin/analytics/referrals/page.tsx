"use client";

import { Staff } from "@/components/admin";
import { useAnalytics, FilterBar, AnalyticsNav } from "@/components/analytics";
import { Donut, HBars, DataTable, SERIES } from "@/components/charts";
import { Card, Screen, inr } from "@/components/ui";
import { statusCounts } from "@/lib/store/selectors";

/** Screen 105 – Referral Analytics (by status and service) */
export default function ReferralAnalytics() {
  const { db, refs, L } = useAnalytics();
  const c = statusCounts(refs);
  const segs = [
    { label: L("New", "नए"), value: c.new, color: SERIES[0] },
    { label: L("In progress", "प्रगति में"), value: c.in_progress, color: SERIES[3] },
    { label: L("Needs action", "कार्रवाई ज़रूरी"), value: c.needs_action, color: SERIES[2] },
    { label: L("Completed", "पूर्ण"), value: c.completed, color: SERIES[1] },
    { label: L("Rejected", "अस्वीकृत"), value: c.rejected, color: "#94a3b8" },
  ];
  const by = db.services.map((s) => ({ s, n: refs.filter((r) => r.lines.some((l) => l.serviceId === s.id)).length, fees: refs.reduce((a, r) => a + r.lines.filter((l) => l.serviceId === s.id).reduce((b, l) => b + l.serviceFee, 0), 0) })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Referral Analytics", "रेफ़रल विश्लेषण")} back="/admin/analytics/">
        <AnalyticsNav active="/admin/analytics/referrals/" />
        <FilterBar />
        <Card><Donut title="Referrals by status" segments={segs} centre={refs.length} sub={L("referrals", "रेफ़रल")} /></Card>
        <Card>
          <div className="mb-3 text-sm font-semibold">{L("By service", "सेवा अनुसार")}</div>
          <HBars items={by.map((x) => ({ label: x.s.nameEn, value: x.n, sub: inr(x.fees) }))} />
          <DataTable head={["Service", "Referrals", "Fees (₹)"]} rows={by.map((x) => [x.s.nameEn, x.n, x.fees / 100])} />
        </Card>
      </Screen>
    </Staff>
  );
}
