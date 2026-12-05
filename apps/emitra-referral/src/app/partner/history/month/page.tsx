"use client";

import { useMemo, useState } from "react";
import { FileStack, CheckCircle2, IndianRupee, Percent } from "lucide-react";
import { usePartner, Perm } from "@/components/partner";
import { HistoryNav } from "@/components/history";
import { BarChart, DataTable } from "@/components/charts";
import { Card, Screen, Select, Stat, inr, inrShort } from "@/components/ui";
import { lastMonths, monthKey, monthLabel, monthStats } from "@/lib/store/selectors";

/** Screen 44 – Monthly Business History */
function Inner() {
  const { refs, L, can } = usePartner();
  const months = lastMonths(12);
  const [m, setM] = useState(months[months.length - 1]);
  const st = monthStats(refs, m);
  const prev = monthStats(refs, months[months.indexOf(m) - 1] ?? "");
  const daily = useMemo(() => {
    const [y, mo] = m.split("-").map(Number);
    const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const counts = Array(days).fill(0);
    for (const r of refs) if (monthKey(r.submittedAt) === m) counts[new Date(r.submittedAt + 330 * 60000).getUTCDate() - 1]++;
    return counts;
  }, [refs, m]);
  const delta = (a: number, b: number) => (b ? `${a >= b ? "▲" : "▼"} ${Math.abs(Math.round(((a - b) / b) * 100))}% ${L("vs last month", "पिछले माह से")}` : undefined);
  return (
    <Screen title={L("Business History", "व्यवसाय इतिहास")} back="/partner/money/">
      <HistoryNav />
      <Select aria-label="Month" value={m} onChange={(e) => setM(e.target.value)} options={[...months].reverse().map((k) => ({ value: k, label: monthLabel(k, "long") }))} />
      <div className="grid grid-cols-2 gap-2">
        <Stat icon={FileStack} label={L("Referrals", "रेफ़रल")} value={st.referrals} sub={delta(st.referrals, prev.referrals)} testId="month-referrals" />
        <Stat icon={CheckCircle2} tone="green" label={L("Completed", "पूर्ण")} value={st.completed} />
        <Stat icon={IndianRupee} tone="purple" label={L("Service fees", "सेवा शुल्क")} value={inrShort(st.fees)} sub={delta(st.fees, prev.fees)} />
        {can("view_earnings") ? <Stat icon={Percent} tone="orange" label={L("Commission", "कमीशन")} value={inrShort(st.commission)} /> : <Stat icon={Percent} tone="gray" label={L("Rejected", "अस्वीकृत")} value={st.rejected} />}
      </div>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Referrals per day", "प्रति दिन रेफ़रल")} – {monthLabel(m, "long")}</div>
        <BarChart title="Referrals per day" labels={daily.map((_, i) => String(i + 1))} series={[{ name: L("Referrals", "रेफ़रल"), values: daily }]} />
        <DataTable head={["Day", "Referrals"]} rows={daily.map((v, i) => [i + 1, v]).filter((r) => r[1])} />
      </Card>
      <Card>
        <div className="text-sm"><span className="text-muted">{L("Collected from customers", "ग्राहकों से प्राप्त")}:</span> <b>{inr(st.collected)}</b></div>
        <div className="text-sm"><span className="text-muted">{L("Rejected", "अस्वीकृत")}:</span> <b>{st.rejected}</b></div>
      </Card>
    </Screen>
  );
}

export default function Month() {
  return <Perm p="view_analytics" what="business history"><Inner /></Perm>;
}
