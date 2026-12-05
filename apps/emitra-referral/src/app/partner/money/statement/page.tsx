"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { Download, List, QrCode, Info } from "lucide-react";
import { useStatement, StatementPill } from "@/components/money";
import { Perm } from "@/components/partner";
import { Banner, Btn, Card, Empty, KV, Screen, Select, Stat, inr, weekRange, fmtDate, printHtml } from "@/components/ui";

/** Screen 36 – Weekly Statement (Mon–Sun) */
function Inner() {
  const { s, all, partner, db, L } = useStatement();
  const router = useRouter();
  if (!s) return <Screen title={L("Weekly Statement", "साप्ताहिक स्टेटमेंट")} back><Empty icon={Info} title={L("No statements yet", "अभी कोई स्टेटमेंट नहीं")} sub={L("Statements are generated every Monday.", "हर सोमवार स्टेटमेंट बनता है।")} /></Screen>;
  const pdf = () => {
    const refs = db.referrals.filter((r) => s.entryIds.includes(`c-${r.id}`));
    printHtml(`Statement ${s.weekKey}`, `<h1>Weekly Statement – ${partner.centreName}</h1><div class="muted">${partner.code} · ${weekRange(s.weekStart, s.weekEnd)} · Generated ${fmtDate(s.generatedAt)} · Due ${fmtDate(s.dueAt)}</div>
      <table><tr><th>Item</th><th class="r">Amount</th></tr>
      <tr><td>Collected from customers</td><td class="r">${inr(s.collected)}</td></tr><tr><td>Less commission kept</td><td class="r">− ${inr(s.commission)}</td></tr>
      <tr><td>Reversals</td><td class="r">${inr(s.reversals)}</td></tr><tr><td>Adjustments</td><td class="r">${inr(s.adjustments)}</td></tr><tr><td>Brought forward</td><td class="r">${inr(s.broughtForward)}</td></tr>
      <tr class="total"><td>Net amount to remit</td><td class="r">${inr(s.net)}</td></tr></table>
      <table><tr><th>Referral</th><th>Customer</th><th>Service</th><th class="r">Collected</th><th class="r">Rate</th><th class="r">Commission</th></tr>
      ${refs.map((r) => `<tr><td>${r.id}</td><td>${r.customer.name}</td><td>${r.lines.map((l) => l.serviceName).join(", ")}</td><td class="r">${inr(r.amountCollected)}</td><td class="r">${r.lines.map((l) => l.lockedRate + "%").join("/")}</td><td class="r">${inr(r.lines.reduce((a, l) => a + l.commission, 0))}</td></tr>`).join("")}</table>`);
  };
  return (
    <Screen title={L("Weekly Statement", "साप्ताहिक स्टेटमेंट")} back="/partner/money/">
      <Select aria-label="Statement week" value={s.weekKey} onChange={(e) => router.replace(`/partner/money/statement/?week=${e.target.value}`)}
        options={[...all].reverse().map((x) => ({ value: x.weekKey, label: `${weekRange(x.weekStart, x.weekEnd)} ${new Date(x.weekStart).getFullYear()}` }))} />
      <div className="flex items-center justify-between text-sm"><span className="text-muted">{L("Mon–Sun · generated", "सोम–रवि · बना")} {fmtDate(s.generatedAt)}</span><StatementPill s={s} /></div>
      <div className="grid grid-cols-2 gap-3">
        <Stat tone="blue" label={L("Collected", "प्राप्त")} value={inr(s.collected)} />
        <Stat tone="green" label={L("Commission", "कमीशन")} value={inr(s.commission)} />
      </div>
      <Card className="bg-violet-50 text-center">
        <div className="text-sm text-muted">{L("Net amount to remit", "जमा करनी कुल राशि")}</div>
        <div className="text-3xl font-bold text-navy" data-testid="statement-net">{inr(s.net)}</div>
        <div className="text-xs text-muted">{L("Due by", "देय तिथि")} {fmtDate(s.dueAt)} ({db.settings.overdueGraceDays} {L("day grace", "दिन की छूट")})</div>
      </Card>
      <Card>
        <div className="mb-1 font-semibold">{L("Statement Breakdown", "स्टेटमेंट विवरण")}</div>
        <KV k={L("Service fees + govt. fees collected", "प्राप्त सेवा + सरकारी शुल्क")} v={inr(s.collected)} />
        <KV k={L("Less: commission kept", "घटाएँ: रखा गया कमीशन")} v={`− ${inr(s.commission)}`} tone="green" />
        <KV k={L("Reversals", "रिवर्सल")} v={inr(s.reversals)} />
        <KV k={L("Adjustments", "समायोजन")} v={inr(s.adjustments)} />
        <KV k={L("Brought forward", "पिछला शेष")} v={inr(s.broughtForward)} />
        <div className="mt-1 border-t border-line pt-1"><KV k={L("Net to remit", "कुल जमा")} v={inr(s.net)} strong /></div>
        <div className="mt-1 text-xs text-muted">{s.referralCount} {L("referrals completed this week", "रेफ़रल इस सप्ताह पूर्ण")}</div>
      </Card>
      {s.status === "carried_forward" ? <Banner tone="gray">{L("This balance was carried forward to the next statement.", "यह शेष अगले स्टेटमेंट में जोड़ा गया।")}</Banner> : null}
      <Btn variant="outline" block icon={List} href={`/partner/money/statement/entries/?week=${s.weekKey}`}>{L("View all entries", "सभी प्रविष्टियाँ देखें")}</Btn>
      <Btn variant="dark" block icon={Download} onClick={pdf}>{L("Download PDF", "PDF डाउनलोड करें")}</Btn>
      {s.status === "generated" && s.net > 0 ? <Btn block icon={QrCode} href={`/partner/money/pay/?week=${s.weekKey}`}>{L("Pay now", "अभी भुगतान करें")}</Btn> : null}
      {s.status !== "generated" && s.payment ? <Btn variant="ghost" block href={`/partner/money/pay/status/?week=${s.weekKey}`}>{L("Payment status", "भुगतान स्थिति")}</Btn> : null}
    </Screen>
  );
}

export default function Statement() {
  return <Perm p="view_earnings" what="view settlements"><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
