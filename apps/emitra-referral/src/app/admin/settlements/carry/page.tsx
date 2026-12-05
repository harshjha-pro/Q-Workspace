"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminStatement } from "@/components/admin-money";
import { Banner, Btn, Card, Field, KV, Screen, TextArea, inr, toast, weekRange } from "@/components/ui";
import { weekOf, addDays } from "@/lib/week";

/** Screen 101 – Settlement Carry Forward (previous balance, reason, next statement adjustment) */
function Inner() {
  const { p, s, act, L } = useAdminStatement();
  const router = useRouter();
  const [reason, setReason] = useState("");
  if (!p || !s) return <Screen title={L("Carry Forward", "आगे बढ़ाएँ")} back="/admin/settlements/dues/"><Banner tone="red">{L("Statement not found", "स्टेटमेंट नहीं मिला")}</Banner></Screen>;
  const next = weekOf(addDays(s.weekEnd, 1));
  const can = s.status === "generated";
  return (
    <Staff p="settlements" what="carry forward">
      <Screen title={L("Carry Forward", "आगे बढ़ाएँ")} back={`/admin/settlements/statement/?p=${p.id}&week=${s.weekKey}`} sub={p.centreName}>
        <Card>
          <KV k={L("Statement", "स्टेटमेंट")} v={weekRange(s.weekStart, s.weekEnd)} />
          <KV k={L("Previous balance (brought forward)", "पिछला शेष")} v={inr(s.broughtForward)} />
          <KV k={L("This week's net", "इस सप्ताह का शुद्ध")} v={inr(s.net)} strong />
        </Card>
        <Card className="flex items-center justify-around text-center text-sm">
          <div><div className="text-muted">{weekRange(s.weekStart, s.weekEnd)}</div><div className="text-lg font-bold line-through decoration-danger">{inr(s.net)}</div></div>
          <ArrowRight className="size-5 text-blue" />
          <div><div className="text-muted">{weekRange(next.start, next.end)}</div><div className="text-lg font-bold text-blue">+ {inr(s.net)}</div></div>
        </Card>
        <Field label={L("Reason", "कारण")} required><TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="carry-reason" /></Field>
        <div className="flex flex-wrap gap-1">{["Amount below minimum settlement", "Partner requested extension (festival)", "Dispute under review"].map((x) => <button key={x} onClick={() => setReason(x)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{x}</button>)}</div>
        {!can ? <Banner tone="orange">{L("Only unpaid statements can be carried forward.", "केवल अदत्त स्टेटमेंट आगे बढ़ाए जा सकते हैं।")}</Banner> : null}
        <Btn block disabled={!can || reason.trim().length < 5} onClick={() => { act.carryForward(p.id, s.weekKey, s.net, reason.trim()); toast(L("Balance carried forward – partner notified", "शेष आगे बढ़ाया – पार्टनर को सूचित")); router.replace(`/admin/settlements/statement/?p=${p.id}&week=${s.weekKey}`); }} data-testid="carry-confirm">{L("Carry forward to next statement", "अगले स्टेटमेंट में जोड़ें")}</Btn>
      </Screen>
    </Staff>
  );
}

export default function Carry() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
