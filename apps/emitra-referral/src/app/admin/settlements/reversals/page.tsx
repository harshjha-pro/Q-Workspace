"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { Undo2, Plus } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Field, Input, KV, Modal, Screen, TextArea, fmtDateTime, inr, toast, useParam } from "@/components/ui";
import { referralTotalsOf } from "@/lib/store/selectors";

/** Screen 102 – Commission Reversals (cancellation/refund, reason, next statement adjustment) */
function Inner() {
  const { db, act, L, partnerOf, userName } = useAdmin();
  const pre = useParam("ref");
  const [open, setOpen] = useState(!!pre);
  const [refId, setRefId] = useState(pre ?? "");
  const [reason, setReason] = useState("");
  const r = db.referrals.find((x) => x.id.toLowerCase() === refId.trim().toLowerCase());
  const eligible = r && r.completedAt && r.status !== "cancelled";
  const list = [...db.adjustments].sort((a, b) => b.at - a.at);
  return (
    <Staff p="settlements" what="commission reversals">
      <Screen title={L("Commission Reversals", "कमीशन रिवर्सल")} back="/admin/settlements/" right={<button aria-label="New reversal" onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-white/10"><Plus className="size-5" /></button>}>
        <Banner tone="blue">{L("A reversal claws back the commission of a completed referral (cancellation or refund). It is added to the partner's next weekly statement; the original record is kept permanently.", "रिवर्सल पूर्ण रेफ़रल का कमीशन वापस लेता है। यह पार्टनर के अगले साप्ताहिक स्टेटमेंट में जुड़ता है; मूल रिकॉर्ड स्थायी रहता है।")}</Banner>
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.map((a) => (
              <div key={a.id} className="px-4 py-3">
                <div className="flex justify-between"><Link href={a.referralId ? `/admin/referral/?id=${a.referralId}` : "#"} className="text-sm font-semibold text-blue">{a.referralId ?? a.type}</Link><b className="text-danger">+{inr(a.amount)}</b></div>
                <div className="text-xs text-muted">{partnerOf(a.partnerId)?.centreName} · {a.reason}</div>
                <div className="text-[11px] text-muted">{userName(a.by)} · {fmtDateTime(a.at)}</div>
              </div>
            ))}
          </div>
        ) : <p className="text-center text-sm text-muted">{L("No reversals yet", "अभी कोई रिवर्सल नहीं")}</p>}
        <Btn block icon={Undo2} onClick={() => setOpen(true)} data-testid="new-reversal">{L("New reversal", "नया रिवर्सल")}</Btn>
        <Modal open={open} onClose={() => setOpen(false)} title={L("Reverse commission", "कमीशन रिवर्स करें")}>
          <div className="space-y-3">
            <Field label={L("Referral ID", "रेफ़रल आईडी")} required><Input value={refId} onChange={(e) => setRefId(e.target.value.toUpperCase())} placeholder="EM-10234" data-testid="rev-ref" /></Field>
            {refId && !r ? <Banner tone="red">{L("Referral not found", "रेफ़रल नहीं मिला")}</Banner> : null}
            {r && !eligible ? <Banner tone="orange">{r.status === "cancelled" ? L("Already cancelled/reversed", "पहले ही रद्द/रिवर्स") : L("Only completed referrals have confirmed commission to reverse. Cancel it instead.", "केवल पूर्ण रेफ़रल का कमीशन रिवर्स होता है। इसे रद्द करें।")}</Banner> : null}
            {r && eligible ? <Card className="bg-canvas"><KV k={L("Partner", "पार्टनर")} v={partnerOf(r.partnerId)?.centreName} /><KV k={L("Customer", "ग्राहक")} v={r.customer.name} /><KV k={L("Commission to reverse", "रिवर्स होने वाला कमीशन")} v={inr(referralTotalsOf(r).commission)} strong /></Card> : null}
            <Field label={L("Reason", "कारण")} required><TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="rev-reason" /></Field>
            <div className="flex flex-wrap gap-1">{["Customer refund", "Application cancelled by RTO", "Duplicate referral"].map((x) => <button key={x} onClick={() => setReason(x)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{x}</button>)}</div>
            <Btn variant="danger" block disabled={!eligible || reason.trim().length < 5} onClick={() => { act.addReversal(r!.id, reason.trim()); setOpen(false); setRefId(""); setReason(""); toast(L("Reversal recorded – added to next statement", "रिवर्सल दर्ज – अगले स्टेटमेंट में")); }} data-testid="rev-confirm">{L("Reverse commission", "कमीशन रिवर्स करें")}</Btn>
          </div>
        </Modal>
      </Screen>
    </Staff>
  );
}

export default function Reversals() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
