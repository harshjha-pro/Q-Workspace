"use client";

import Link from "next/link";
import { useState } from "react";
import { BellRing } from "lucide-react";
import { useDues, Staff, bucketOf, BUCKETS, useAdmin } from "@/components/admin";
import { StatementPill } from "@/components/money";
import { Btn, Chips, Empty, Screen, inr } from "@/components/ui";

/** Screen 92 – Partner Dues Board (sorted by amount, age buckets, payment status) */
export default function Dues() {
  const { L } = useAdmin();
  const dues = useDues();
  const [b, setB] = useState<"all" | (typeof BUCKETS)[number]>("all");
  const rows = dues.filter((d) => d.total > 0).map((d) => ({ ...d, bucket: bucketOf(d.maxDaysOverdue), latest: d.open[d.open.length - 1] })).sort((a, z) => z.total - a.total);
  const list = rows.filter((r) => b === "all" || r.bucket === b);
  const totals = BUCKETS.map((k) => ({ k, v: rows.filter((r) => r.bucket === k).reduce((a, r) => a + r.total, 0), n: rows.filter((r) => r.bucket === k).length }));
  return (
    <Staff p="settlements" what="partner dues">
      <Screen title={L("Partner Dues", "पार्टनर बकाया")} back="/admin/settlements/">
        <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
          {totals.map((t, i) => <button key={t.k} onClick={() => setB(b === t.k ? "all" : t.k)} className={`card p-2 ${b === t.k ? "ring-2 ring-blue" : ""}`}><div className={`font-semibold ${["text-muted", "text-warning", "text-danger", "text-danger"][i]}`}>{t.k}</div><div className="text-sm font-bold">{inr(t.v).replace(/\.\d+$/, "")}</div><div className="text-muted">{t.n}</div></button>)}
        </div>
        <Chips value={b} onChange={setB} options={[{ value: "all", label: `${L("All", "सभी")} (${rows.length})` }, ...BUCKETS.map((k) => ({ value: k, label: k }))]} />
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.map((r) => (
              <Link key={r.p.id} href={`/admin/settlements/statement/?p=${r.p.id}&week=${r.latest?.weekKey ?? ""}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid={`due-${r.p.code}`}>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{r.p.centreName}</div><div className="text-xs text-muted">{r.open.length} {L("open statement(s)", "खुले स्टेटमेंट")} · {r.bucket}</div></div>
                <div className="text-right"><div className="font-bold">{inr(r.total)}</div>{r.latest ? <StatementPill s={r.latest} /> : null}</div>
              </Link>
            ))}
          </div>
        ) : <Empty icon={BellRing} title={L("No dues in this bucket", "इस समूह में कोई बकाया नहीं")} />}
        {rows.some((r) => r.overdue.length) ? <Btn variant="outline" block icon={BellRing} href={`/admin/settlements/remind/?p=${rows.filter((r) => r.overdue.length).map((r) => r.p.id).join(",")}`}>{L("Remind all overdue", "सभी बकाया को रिमाइंड करें")}</Btn> : null}
      </Screen>
    </Staff>
  );
}
