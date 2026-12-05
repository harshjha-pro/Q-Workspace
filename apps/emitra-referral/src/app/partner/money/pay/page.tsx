"use client";

import { Suspense, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, Smartphone, Landmark } from "lucide-react";
import { useStatement } from "@/components/money";
import { Perm } from "@/components/partner";
import { Banner, Btn, Card, KV, Screen, copyText, inr, weekRange } from "@/components/ui";

/** Screen 38 – Payment Screen (UPI button, QR, bank details) */
function Inner() {
  const { s, db, partner, L } = useStatement(true);
  const [qr, setQr] = useState<string | null>(null);
  const st = db.settings;
  const amount = s ? Math.max(0, s.net) : 0;
  const upi = s ? `upi://pay?pa=${encodeURIComponent(st.adminUpi)}&pn=${encodeURIComponent(st.adminPayee)}&am=${(amount / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`${partner.code} week ${s.weekKey}`)}` : "";
  useEffect(() => {
    if (upi) QRCode.toDataURL(upi, { margin: 1, width: 220, color: { dark: "#0b2a5b" } }).then(setQr);
  }, [upi]);
  if (!s) return null;
  if (s.status !== "generated") return <Screen title={L("Make Payment", "भुगतान करें")} back><Banner tone="green">{L("This statement is already paid or settled.", "इस स्टेटमेंट का भुगतान हो चुका है।")}</Banner><Btn block href={`/partner/money/pay/status/?week=${s.weekKey}`}>{L("Payment status", "भुगतान स्थिति")}</Btn></Screen>;
  return (
    <Screen title={L("Make Payment", "भुगतान करें")} back>
      <Card className="bg-sky text-center">
        <div className="text-sm text-muted">{L("Amount to Pay", "भुगतान राशि")}</div>
        <div className="text-3xl font-bold text-navy" data-testid="pay-amount">{inr(amount)}</div>
        <div className="text-xs text-muted">{weekRange(s.weekStart, s.weekEnd)} · {partner.code}</div>
      </Card>
      <Card className="text-center">
        <div className="font-semibold">{L("Pay via UPI", "UPI से भुगतान करें")}</div>
        <div className="text-xs text-muted">{L("Scan QR or use any UPI app", "QR स्कैन करें या कोई भी UPI ऐप उपयोग करें")}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt="UPI QR code" className="mx-auto mt-3 size-48" /> : <div className="mx-auto mt-3 size-48 animate-pulse rounded bg-slate-100" />}
        <Btn block className="mt-3" icon={Smartphone} href={upi}>{L("Open UPI app", "UPI ऐप खोलें")}</Btn>
      </Card>
      <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />{L("OR", "या")}<span className="h-px flex-1 bg-line" /></div>
      <Btn variant="outline" block icon={Copy} onClick={() => copyText(st.adminUpi, L("UPI ID copied", "UPI आईडी कॉपी हुई"))}>{L("Copy UPI ID", "UPI आईडी कॉपी करें")} · {st.adminUpi}</Btn>
      <Card>
        <div className="mb-1 flex items-center gap-2 font-semibold"><Landmark className="size-4" />{L("Bank transfer", "बैंक ट्रांसफ़र")}</div>
        <KV k={L("Account name", "खाता नाम")} v={st.adminBank.holder} />
        <KV k={L("Bank", "बैंक")} v={st.adminBank.name} />
        <KV k={L("Account no.", "खाता संख्या")} v={<button onClick={() => copyText(st.adminBank.account)} className="font-mono text-blue">{st.adminBank.account}</button>} />
        <KV k="IFSC" v={<button onClick={() => copyText(st.adminBank.ifsc)} className="font-mono text-blue">{st.adminBank.ifsc}</button>} />
      </Card>
      <Btn variant="dark" block href={`/partner/money/pay/confirm/?week=${s.weekKey}`} data-testid="ive-paid">{L("I've Paid", "मैंने भुगतान कर दिया")}</Btn>
    </Screen>
  );
}

export default function Pay() {
  return <Perm p="view_earnings" what="make payments"><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
