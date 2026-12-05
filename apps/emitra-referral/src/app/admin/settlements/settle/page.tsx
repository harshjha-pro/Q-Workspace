"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Landmark } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminPayment } from "@/components/admin-money";
import { Banner, Btn, Card, KV, Screen, inr, toast, weekRange } from "@/components/ui";

/** Screen 96 – Mark as Settled (confirmation with partner, amount and UTR) */
function Inner() {
  const { pay, p, s, act, L } = useAdminPayment();
  const router = useRouter();
  const [ok, setOk] = useState(false);
  if (!pay || !p) return <Screen title={L("Settle", "सेटल")} back="/admin/settlements/verify/"><Banner tone="red">{L("Payment not found", "भुगतान नहीं मिला")}</Banner></Screen>;
  if (pay.status === "settled") return <Screen title={L("Settled", "सेटल")} back="/admin/settlements/verify/"><Banner tone="green" icon={CheckCircle2}>{L("This statement is already settled.", "यह स्टेटमेंट पहले ही सेटल है।")}</Banner></Screen>;
  return (
    <Staff p="settlements" what="settlements">
      <Screen title={L("Mark as Settled", "सेटल करें")} back={`/admin/settlements/payment/?id=${pay.id}`}>
        <Card className="text-center">
          <Landmark className="mx-auto size-10 text-blue" />
          <div className="mt-2 text-sm text-muted">{L("You are settling", "आप सेटल कर रहे हैं")}</div>
          <div className="text-3xl font-bold">{inr(pay.amount)}</div>
        </Card>
        <Card>
          <KV k={L("Partner", "पार्टनर")} v={`${p.centreName} (${p.code})`} />
          <KV k={L("Statement", "स्टेटमेंट")} v={s ? weekRange(s.weekStart, s.weekEnd) : pay.weekKey} />
          <KV k="UTR" v={<span className="font-mono">{pay.utr}</span>} />
          <KV k={L("Verification", "सत्यापन")} v={pay.status === "verified" ? L("Verified", "सत्यापित") : L("Will be verified now", "अभी सत्यापित होगा")} />
        </Card>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5 accent-[#0b2a5b]" checked={ok} onChange={(e) => setOk(e.target.checked)} data-testid="settle-check" />{L("I confirm the amount has been received in the business account.", "मैं पुष्टि करता/करती हूँ कि राशि व्यवसाय खाते में प्राप्त हुई है।")}</label>
        <Btn block disabled={!ok} onClick={() => { act.settlePayment(pay.id); toast(L("Statement settled – partner notified", "स्टेटमेंट सेटल – पार्टनर को सूचित")); router.replace("/admin/settlements/verify/"); }} data-testid="settle-confirm">{L("Confirm settlement", "सेटलमेंट की पुष्टि करें")}</Btn>
      </Screen>
    </Staff>
  );
}

export default function Settle() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
