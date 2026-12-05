"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useStatement } from "@/components/money";
import { Perm } from "@/components/partner";
import { Screen, Tabs, inr, fmtDay, weekRange } from "@/components/ui";
import { ledgerFor } from "@/lib/store/selectors";

/** Screen 37 – Statement Details (each entry linked to its referral) */
function Inner() {
  const { s, db, partner, L } = useStatement();
  const [tab, setTab] = useState<"all" | "ref" | "adj">("all");
  if (!s) return null;
  const entries = ledgerFor(db, partner.id).filter((e) => s.entryIds.includes(e.id));
  const rows = entries.filter((e) => tab === "all" || (tab === "ref" ? e.type === "collection" || e.type === "commission" : e.type === "reversal" || e.type === "adjustment"));
  const label = { collection: L("Collected", "प्राप्त"), commission: L("Commission kept", "कमीशन"), reversal: L("Reversal", "रिवर्सल"), adjustment: L("Adjustment", "समायोजन") };
  const total = rows.reduce((a, e) => a + e.amount, 0);
  return (
    <Screen title={L("Statement Details", "स्टेटमेंट विवरण")} back sub={weekRange(s.weekStart, s.weekEnd)}>
      <Tabs value={tab} onChange={setTab} options={[{ value: "all", label: L("All Entries", "सभी") }, { value: "ref", label: L("Referrals", "रेफ़रल") }, { value: "adj", label: L("Adjustments", "समायोजन") }]} />
      <div className="card divide-y divide-line overflow-hidden p-0">
        {s.broughtForward && tab !== "ref" ? <div className="flex justify-between px-4 py-3 text-sm"><span>{L("Brought forward", "पिछला शेष")}</span><b>{inr(s.broughtForward)}</b></div> : null}
        {rows.map((e) => {
          const r = db.referrals.find((x) => x.id === e.referralId);
          return (
            <Link key={e.id} href={r ? `/partner/referral/?id=${r.id}` : "#"} className="flex items-center justify-between px-4 py-3 hover:bg-canvas">
              <div>
                <div className="text-sm font-semibold">{r ? r.lines.map((l) => l.serviceName).join(", ") : e.note}</div>
                <div className="text-xs text-muted">{e.referralId ?? ""} · {label[e.type]}{e.note && r ? ` · ${e.note}` : ""}</div>
              </div>
              <div className="text-right">
                <div className={`text-sm font-semibold ${e.amount < 0 ? "text-success" : "text-ink"}`}>{e.amount < 0 ? "−" : "+"}{inr(Math.abs(e.amount))}</div>
                <div className="text-xs text-muted">{fmtDay(e.at)}</div>
              </div>
            </Link>
          );
        })}
        {!rows.length ? <div className="px-4 py-6 text-center text-sm text-muted">{L("No entries", "कोई प्रविष्टि नहीं")}</div> : null}
      </div>
      <div className="card flex justify-between bg-sky p-4 font-bold"><span>{L("Total", "कुल")}</span><span>{inr(total + (tab !== "ref" ? s.broughtForward : 0))}</span></div>
    </Screen>
  );
}

export default function Entries() {
  return <Perm p="view_earnings" what="view settlements"><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
