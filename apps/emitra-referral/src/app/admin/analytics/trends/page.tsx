"use client";

import { useState } from "react";
import { useAdmin, Staff } from "@/components/admin";
import { AnalyticsNav } from "@/components/analytics";
import { BarChart, LineChart, DataTable } from "@/components/charts";
import { rupeeAxis } from "@/components/history";
import { Card, Chips, Screen, inr } from "@/components/ui";
import { lastMonths, monthLabel, monthStats } from "@/lib/store/selectors";

/** Screen 104 – Fees & Commission Trends (monthly and yearly) */
export default function Trends() {
  const { db, L } = useAdmin();
  const [mode, setMode] = useState<"monthly" | "yearly">("monthly");
  const months = lastMonths(12);
  const st = months.map((k) => monthStats(db.referrals, k));
  const years = [...new Set(db.referrals.map((r) => new Date(r.submittedAt).getFullYear()))].sort();
  const ys = years.map((y) => {
    const ks = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, "0")}`);
    const m = ks.map((k) => monthStats(db.referrals, k));
    return { y, fees: m.reduce((a, x) => a + x.fees, 0), commission: m.reduce((a, x) => a + x.commission, 0), referrals: m.reduce((a, x) => a + x.referrals, 0) };
  });
  const total = st.reduce((a, x) => a + x.fees, 0);
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Fees & Commission", "शुल्क और कमीशन")} back="/admin/analytics/">
        <AnalyticsNav active="/admin/analytics/trends/" />
        <Chips value={mode} onChange={setMode} options={[{ value: "monthly", label: L("Monthly", "मासिक") }, { value: "yearly", label: L("Yearly", "वार्षिक") }]} />
        {mode === "monthly" ? (
          <Card>
            <div className="text-sm text-muted">{L("Service fees, last 12 months", "सेवा शुल्क, पिछले 12 माह")}</div>
            <div className="text-2xl font-bold">{inr(total)}</div>
            <LineChart title="Monthly service fees and commission" labels={months.map((k) => monthLabel(k))} format={rupeeAxis} series={[{ name: L("Service fees", "सेवा शुल्क"), values: st.map((x) => x.fees / 100) }, { name: L("Commission", "कमीशन"), values: st.map((x) => x.commission / 100) }]} />
            <DataTable head={["Month", "Fees (₹)", "Commission (₹)", "Net to business (₹)"]} rows={months.map((k, i) => [monthLabel(k, "long"), st[i].fees / 100, st[i].commission / 100, (st[i].fees - st[i].commission) / 100])} />
          </Card>
        ) : (
          <Card>
            <BarChart title="Yearly service fees and commission" labels={ys.map((x) => String(x.y))} format={rupeeAxis} series={[{ name: L("Service fees", "सेवा शुल्क"), values: ys.map((x) => x.fees / 100) }, { name: L("Commission", "कमीशन"), values: ys.map((x) => x.commission / 100) }]} />
            <DataTable head={["Year", "Referrals", "Fees (₹)", "Commission (₹)"]} rows={ys.map((x) => [x.y, x.referrals, x.fees / 100, x.commission / 100])} />
          </Card>
        )}
        <p className="text-center text-xs text-muted">{L("Commission is counted in the month the referral was completed; fees in the month it was submitted.", "कमीशन पूर्ण होने के माह में और शुल्क जमा होने के माह में गिना जाता है।")}</p>
      </Screen>
    </Staff>
  );
}
