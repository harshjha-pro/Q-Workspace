"use client";

import { Suspense } from "react";
import { Bell, XCircle } from "lucide-react";
import { useStatement } from "@/components/money";
import { Perm } from "@/components/partner";
import { Banner, Btn, Card, Screen, Timeline, fmtDateTime, inr, weekRange } from "@/components/ui";

/** Screen 40 – Payment Verification Status */
function Inner() {
  const { s, db, partner, L } = useStatement();
  if (!s) return null;
  const pays = db.payments.filter((p) => p.partnerId === partner.id && p.weekKey === s.weekKey).sort((a, b) => b.submittedAt - a.submittedAt);
  const p = pays[0];
  const rejected = p?.status === "rejected";
  const items = [
    { title: L("Statement Generated", "स्टेटमेंट बना"), sub: fmtDateTime(s.generatedAt), state: "done" as const },
    { title: L("Payment Submitted", "भुगतान जमा"), sub: p ? `${fmtDateTime(p.submittedAt)} · UTR ${p.utr}` : undefined, state: p ? ("done" as const) : ("current" as const) },
    { title: L("Under Admin Verification", "एडमिन सत्यापन"), sub: p && p.status === "submitted" ? L("Usually within 1 working day", "आमतौर पर 1 कार्य दिवस में") : undefined, state: rejected ? ("bad" as const) : p?.status === "submitted" ? ("current" as const) : p ? ("done" as const) : ("todo" as const) },
    { title: L("Verified", "सत्यापित"), sub: p?.verifiedAt && !rejected ? fmtDateTime(p.verifiedAt) : undefined, state: p && (p.status === "verified" || p.status === "settled") ? ("done" as const) : ("todo" as const) },
    { title: L("Settled", "सेटल"), sub: p?.settledAt ? fmtDateTime(p.settledAt) : undefined, state: p?.status === "settled" ? ("done" as const) : ("todo" as const) },
  ];
  return (
    <Screen title={L("Payment Status", "भुगतान स्थिति")} back="/partner/money/">
      <Card>
        <div className="text-sm text-muted">{weekRange(s.weekStart, s.weekEnd)}</div>
        <div className="text-2xl font-bold">{inr(s.net)}</div>
      </Card>
      <Card><Timeline items={items} /></Card>
      {rejected ? (
        <>
          <Banner tone="red" icon={XCircle}><b>{L("Payment not verified", "भुगतान सत्यापित नहीं")}:</b> {p.reason}</Banner>
          <Btn block href={`/partner/money/pay/?week=${s.weekKey}`}>{L("Pay again / resubmit UTR", "फिर से भुगतान / UTR जमा करें")}</Btn>
        </>
      ) : p?.status === "submitted" ? <Banner tone="blue" icon={Bell}>{L("You'll be notified once verified.", "सत्यापन होने पर आपको सूचित किया जाएगा।")}</Banner> : null}
      {!p && s.status === "generated" ? <Btn block href={`/partner/money/pay/?week=${s.weekKey}`}>{L("Pay now", "अभी भुगतान करें")}</Btn> : null}
      {pays.length > 1 ? <Card><div className="mb-1 text-sm font-semibold">{L("Earlier attempts", "पिछले प्रयास")}</div>{pays.slice(1).map((x) => <div key={x.id} className="text-xs text-muted">{fmtDateTime(x.submittedAt)} · UTR {x.utr} · {x.status}{x.reason ? ` – ${x.reason}` : ""}</div>)}</Card> : null}
    </Screen>
  );
}

export default function Status() {
  return <Perm p="view_earnings" what="view settlements"><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
