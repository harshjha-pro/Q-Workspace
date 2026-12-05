"use client";

import Link from "next/link";
import { useState } from "react";
import { usePartnerMoney, StatementPill } from "@/components/money";
import { Perm } from "@/components/partner";
import { Btn, Screen, Select, inr, weekRange, downloadFile, toCsv } from "@/components/ui";

/** Screen 41 – Settlement History */
function Inner() {
  const { all, partner, L } = usePartnerMoney();
  const [range, setRange] = useState("13");
  const weeks = range === "all" ? all : all.slice(-Number(range));
  const list = [...weeks].reverse();
  const csv = () => downloadFile(`settlements-${partner.code}.csv`, toCsv([["Week start", "Collected", "Commission", "Reversals", "Brought forward", "Net", "Status"], ...list.map((s) => [s.weekKey, s.collected / 100, s.commission / 100, s.reversals / 100, s.broughtForward / 100, s.net / 100, s.status])]));
  return (
    <Screen title={L("Settlement History", "सेटलमेंट इतिहास")} back="/partner/money/">
      <Select aria-label="Date range" value={range} onChange={(e) => setRange(e.target.value)} options={[{ value: "13", label: L("Last 3 Months", "पिछले 3 महीने") }, { value: "26", label: L("Last 6 Months", "पिछले 6 महीने") }, { value: "52", label: L("Last 12 Months", "पिछले 12 महीने") }, { value: "all", label: L("All time", "सभी") }]} />
      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-[1.4fr_1fr_1fr] bg-slate-50 px-4 py-2 text-xs font-semibold text-muted"><span>{L("Week", "सप्ताह")}</span><span className="text-right">{L("Amount", "राशि")}</span><span className="text-right">{L("Status", "स्थिति")}</span></div>
        {list.map((s) => (
          <Link key={s.weekKey} href={`/partner/money/statement/?week=${s.weekKey}`} className="grid grid-cols-[1.4fr_1fr_1fr] items-center border-t border-line px-4 py-3 text-sm hover:bg-canvas">
            <span>{weekRange(s.weekStart, s.weekEnd)}<span className="block text-xs text-muted">{new Date(s.weekStart).getFullYear()}</span></span>
            <span className="text-right font-semibold">{inr(s.net)}</span>
            <span className="text-right"><StatementPill s={s} /></span>
          </Link>
        ))}
      </div>
      <Btn variant="outline" block onClick={csv}>{L("Export CSV", "CSV निर्यात")}</Btn>
    </Screen>
  );
}

export default function History() {
  return <Perm p="view_earnings" what="view settlements"><Inner /></Perm>;
}
