"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, XCircle, AlertTriangle, ImageIcon } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminPayment } from "@/components/admin-money";
import { Banner, Btn, Card, Field, KV, Modal, Pill, Screen, TextArea, fmtDateTime, inr, toast, weekRange } from "@/components/ui";
import { loadBlob } from "@/lib/store";

/** Screen 95 – Verify Payment (verify or reject with a reason) */
function Inner() {
  const { pay, p, s, act, L, userName } = useAdminPayment();
  const [reject, setReject] = useState(false);
  const [reason, setReason] = useState("");
  const [proof, setProof] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null;
    if (pay?.hasProof) loadBlob(`${pay.id}#0`).then((b) => b && setProof((u = URL.createObjectURL(b))));
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [pay]);
  if (!pay || !p) return <Screen title={L("Payment", "भुगतान")} back="/admin/settlements/verify/"><Banner tone="red">{L("Payment not found", "भुगतान नहीं मिला")}</Banner></Screen>;
  const expected = s?.net ?? pay.amount;
  const diff = pay.amount - expected;
  return (
    <Staff p="settlements" what="payment verification">
      <Screen title={L("Verify Payment", "भुगतान सत्यापित करें")} back="/admin/settlements/verify/" sub={p.centreName}>
        <Card>
          <div className="flex justify-between"><span className="text-sm text-muted">{L("Amount paid", "भुगतान राशि")}</span><Pill tone={pay.status === "settled" ? "green" : pay.status === "rejected" ? "red" : pay.status === "verified" ? "purple" : "blue"}>{pay.status}</Pill></div>
          <div className="text-3xl font-bold">{inr(pay.amount)}</div>
          <div className="mt-3">
            <KV k={L("Expected (statement net)", "अपेक्षित (स्टेटमेंट)")} v={inr(expected)} />
            <KV k="UTR" v={<span className="font-mono">{pay.utr}</span>} />
            <KV k={L("Week", "सप्ताह")} v={s ? <Link className="text-blue" href={`/admin/settlements/statement/?p=${p.id}&week=${pay.weekKey}`}>{weekRange(s.weekStart, s.weekEnd)}</Link> : pay.weekKey} />
            <KV k={L("Submitted", "जमा")} v={`${fmtDateTime(pay.submittedAt)} · ${userName(pay.submittedBy)}`} />
            {pay.verifiedAt ? <KV k={pay.status === "rejected" ? L("Rejected", "अस्वीकृत") : L("Verified", "सत्यापित")} v={`${fmtDateTime(pay.verifiedAt)} · ${userName(pay.verifiedBy)}`} /> : null}
            {pay.settledAt ? <KV k={L("Settled", "सेटल")} v={fmtDateTime(pay.settledAt)} /> : null}
          </div>
        </Card>
        {diff !== 0 ? <Banner tone="orange" icon={AlertTriangle}>{diff > 0 ? L("Paid more than expected by", "अपेक्षा से अधिक") : L("Short by", "कम")} {inr(Math.abs(diff))}</Banner> : <Banner tone="green" icon={CheckCircle2}>{L("Amount matches the statement", "राशि स्टेटमेंट से मेल खाती है")}</Banner>}
        {pay.reason ? <Banner tone="red">{pay.reason}</Banner> : null}
        <Card>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><ImageIcon className="size-4" />{L("Payment proof", "भुगतान प्रमाण")}</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {proof ? <img src={proof} alt="Payment screenshot" className="max-h-96 w-full rounded-xl border border-line object-contain" /> : <p className="text-sm text-muted">{pay.hasProof ? L("Screenshot attached (sample data – no image stored)", "स्क्रीनशॉट संलग्न (नमूना डेटा)") : L("No screenshot – check UTR in bank statement", "स्क्रीनशॉट नहीं – बैंक स्टेटमेंट में UTR जाँचें")}</p>}
        </Card>
        {pay.status === "submitted" ? (
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="danger-outline" icon={XCircle} onClick={() => setReject(true)} data-testid="pay-reject">{L("Reject", "अस्वीकारें")}</Btn>
            <Btn icon={CheckCircle2} onClick={() => { act.verifyPayment(pay.id); toast(L("Payment verified", "भुगतान सत्यापित")); }} data-testid="pay-verify">{L("Verify", "सत्यापित करें")}</Btn>
          </div>
        ) : null}
        {pay.status === "verified" || pay.status === "submitted" ? <Btn variant="dark" block href={`/admin/settlements/settle/?id=${pay.id}`} data-testid="pay-settle">{L("Mark as settled", "सेटल करें")}</Btn> : null}
        <Modal open={reject} onClose={() => setReject(false)} title={L("Reject payment", "भुगतान अस्वीकारें")}>
          <Field label={L("Reason (shown to partner)", "कारण (पार्टनर को दिखेगा)")} required><TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="pay-reject-reason" /></Field>
          <div className="mt-2 flex flex-wrap gap-1">{["UTR not found in bank statement", "Amount received is less than due", "Duplicate UTR"].map((x) => <button key={x} onClick={() => setReason(x)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{x}</button>)}</div>
          <Btn variant="danger" block className="mt-4" disabled={reason.trim().length < 5} onClick={() => { act.rejectPayment(pay.id, reason.trim()); setReject(false); toast(L("Payment rejected – partner notified", "भुगतान अस्वीकृत – पार्टनर को सूचित")); }} data-testid="pay-reject-confirm">{L("Reject", "अस्वीकारें")}</Btn>
        </Modal>
      </Screen>
    </Staff>
  );
}

export default function VerifyPayment() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
