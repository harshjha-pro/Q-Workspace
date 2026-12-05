"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldCheck, ImageIcon, ChevronRight } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Chips, Empty, Pill, Screen, ago, inr } from "@/components/ui";
import { statementsFor } from "@/lib/store/selectors";

/** Screen 94 – Payment Verification Queue */
export default function VerifyQueue() {
  const { db, L, partnerOf } = useAdmin();
  const [f, setF] = useState<"submitted" | "verified" | "rejected" | "settled">("submitted");
  const list = db.payments.filter((x) => x.status === f).sort((a, b) => (f === "submitted" ? a.submittedAt - b.submittedAt : b.submittedAt - a.submittedAt)).slice(0, 80);
  const expected = (pid: string, wk: string) => statementsFor(db, pid).find((s) => s.weekKey === wk)?.net;
  const n = (s: typeof f) => db.payments.filter((x) => x.status === s).length;
  return (
    <Staff p="settlements" what="payment verification">
      <Screen title={L("Payment Verification", "भुगतान सत्यापन")} back="/admin/settlements/">
        <Chips value={f} onChange={setF} options={[{ value: "submitted", label: `${L("To verify", "सत्यापन हेतु")} (${n("submitted")})` }, { value: "verified", label: `${L("To settle", "सेटल हेतु")} (${n("verified")})` }, { value: "rejected", label: L("Rejected", "अस्वीकृत") }, { value: "settled", label: L("Settled", "सेटल") }]} />
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.map((x) => {
              const exp = expected(x.partnerId, x.weekKey);
              const mismatch = exp != null && exp !== x.amount;
              return (
                <Link key={x.id} href={`/admin/settlements/payment/?id=${x.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid="pay-row">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{partnerOf(x.partnerId)?.centreName}</div>
                    <div className="text-xs text-muted">UTR {x.utr} · {L("week", "सप्ताह")} {x.weekKey} · {ago(x.submittedAt)}</div>
                    <div className="mt-0.5 flex gap-1">{x.hasProof ? <Pill tone="blue"><ImageIcon className="mr-1 inline size-3" />{L("Proof", "प्रमाण")}</Pill> : null}{mismatch ? <Pill tone="red">{L("Expected", "अपेक्षित")} {inr(exp!)}</Pill> : null}</div>
                  </div>
                  <b>{inr(x.amount)}</b><ChevronRight className="size-4 text-muted" />
                </Link>
              );
            })}
          </div>
        ) : <Empty icon={ShieldCheck} title={L("Nothing here", "यहाँ कुछ नहीं")} />}
      </Screen>
    </Staff>
  );
}
