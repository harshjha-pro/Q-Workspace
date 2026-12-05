"use client";

import { useState } from "react";
import { usePartnerMoney } from "@/components/money";
import { Perm } from "@/components/partner";
import { HistoryNav, rupeeAxis } from "@/components/history";
import { LineChart, DataTable } from "@/components/charts";
import { Card, Chips, Screen, inr } from "@/components/ui";

/** Screen 48 – Settlement Trend (weekly collected, commission kept, remitted) */
function Inner() {
  const { all, L } = usePartnerMoney();
  const [n, setN] = useState<"8" | "13" | "26">("13");
  const w = all.slice(-Number(n));
  const remitted = (s: (typeof w)[number]) => (s.status === "settled" || s.status === "verified" ? Math.max(0, s.net) : 0);
  const labels = w.map((s) => s.weekStart.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }));
  const t = { c: w.reduce((a, s) => a + s.collected, 0), k: w.reduce((a, s) => a + s.commission, 0), r: w.reduce((a, s) => a + remitted(s), 0) };
  return (
    <Screen title={L("Settlement Trend", "सेटलमेंट ट्रेंड")} back="/partner/money/">
      <HistoryNav />
      <Chips value={n} onChange={setN} options={[{ value: "8", label: L("8 weeks", "8 सप्ताह") }, { value: "13", label: L("3 months", "3 माह") }, { value: "26", label: L("6 months", "6 माह") }]} />
      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="p-3"><div className="text-xs text-muted">{L("Collected", "प्राप्त")}</div><div className="font-bold">{inr(t.c)}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted">{L("Commission kept", "रखा कमीशन")}</div><div className="font-bold">{inr(t.k)}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted">{L("Remitted", "जमा किया")}</div><div className="font-bold">{inr(t.r)}</div></Card>
      </div>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Weekly", "साप्ताहिक")}</div>
        <LineChart title="Weekly collected, commission kept and remitted" labels={labels} format={rupeeAxis}
          series={[{ name: L("Collected", "प्राप्त"), values: w.map((s) => s.collected / 100) }, { name: L("Commission kept", "रखा कमीशन"), values: w.map((s) => s.commission / 100) }, { name: L("Remitted", "जमा किया"), values: w.map((s) => remitted(s) / 100) }]} />
        <DataTable head={["Week", "Collected (₹)", "Commission (₹)", "Remitted (₹)", "Status"]} rows={w.map((s, i) => [labels[i], s.collected / 100, s.commission / 100, remitted(s) / 100, s.status])} />
      </Card>
    </Screen>
  );
}

export default function Settlements() {
  return <Perm p="view_earnings" what="settlement trends"><Inner /></Perm>;
}
