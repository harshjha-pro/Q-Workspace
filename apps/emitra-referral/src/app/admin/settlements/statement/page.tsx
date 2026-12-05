"use client";

import Link from "next/link";
import { Suspense } from "react";
import { BellRing, ArrowRightLeft, Printer, Wallet, ChevronRight } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminStatement } from "@/components/admin-money";
import { StatementPill } from "@/components/money";
import { Banner, Btn, Card, KV, Screen, Select, SectionTitle, fmtDate, fmtDateTime, inr, printHtml, weekRange } from "@/components/ui";
import { ledgerFor, referralTotalsOf } from "@/lib/store/selectors";
import { useRouter } from "next/navigation";

/** Screen 93 – Partner Statement Detail (weekly breakdown and linked referrals) */
function Inner() {
  const { db, p, all, s, L, userName } = useAdminStatement();
  const router = useRouter();
  if (!p || !s) return <Screen title={L("Statement", "स्टेटमेंट")} back="/admin/settlements/dues/"><Banner tone="gray">{L("No statement found for this partner.", "इस पार्टनर का कोई स्टेटमेंट नहीं।")}</Banner></Screen>;
  const entries = ledgerFor(db, p.id).filter((e) => s.entryIds.includes(e.id));
  const refIds = [...new Set(entries.filter((e) => e.referralId).map((e) => e.referralId!))];
  const refs = refIds.map((id) => db.referrals.find((r) => r.id === id)!).filter(Boolean);
  const meta = db.statementMeta[`${p.id}|${s.weekKey}`];
  const pays = db.payments.filter((x) => x.partnerId === p.id && x.weekKey === s.weekKey);
  const print = () => printHtml(`Statement ${p.code} ${s.weekKey}`, `<h1>${p.centreName} (${p.code})</h1><p>Week ${weekRange(s.weekStart, s.weekEnd)} · generated ${fmtDate(s.generatedAt)} · due ${fmtDate(s.dueAt)}</p><table><tr><td>Collected</td><td>${inr(s.collected)}</td></tr><tr><td>Commission</td><td>−${inr(s.commission)}</td></tr><tr><td>Reversals</td><td>${inr(s.reversals)}</td></tr><tr><td>Adjustments</td><td>${inr(s.adjustments)}</td></tr><tr><td>Brought forward</td><td>${inr(s.broughtForward)}</td></tr><tr><th>Net</th><th>${inr(s.net)}</th></tr></table><h2>Referrals</h2><table>${refs.map((r) => `<tr><td>${r.id}</td><td>${r.customer.name}</td><td>${r.lines.map((l) => l.serviceName).join(", ")}</td><td>${inr(r.amountCollected)}</td><td>${inr(referralTotalsOf(r).commission)}</td></tr>`).join("")}</table>`);
  return (
    <Staff p="settlements" what="statements">
      <Screen title={L("Statement", "स्टेटमेंट")} back="/admin/settlements/dues/" sub={p.centreName} right={<button aria-label="Print / PDF" onClick={print} className="rounded-full p-2 hover:bg-white/10"><Printer className="size-5" /></button>}>
        <Select aria-label="Week" value={s.weekKey} onChange={(e) => router.replace(`/admin/settlements/statement/?p=${p.id}&week=${e.target.value}`)} options={[...all].reverse().map((x) => ({ value: x.weekKey, label: `${weekRange(x.weekStart, x.weekEnd)} · ${inr(x.net)}` }))} />
        <Card>
          <div className="flex items-center justify-between"><span className="text-sm text-muted">{weekRange(s.weekStart, s.weekEnd)}</span><StatementPill s={s} /></div>
          <div className="mt-2 text-3xl font-bold" data-testid="stmt-net">{inr(s.net)}</div>
          <div className="text-xs text-muted">{L("Generated", "बना")} {fmtDate(s.generatedAt)} · {L("Due", "देय")} {fmtDate(s.dueAt)}{s.overdue ? ` · ${s.daysOverdue} ${L("days overdue", "दिन बकाया")}` : ""}</div>
          <div className="mt-3">
            <KV k={L("Collected", "प्राप्त")} v={inr(s.collected)} />
            <KV k={L("Commission kept", "रखा कमीशन")} v={`− ${inr(s.commission)}`} tone="green" />
            <KV k={L("Reversals", "रिवर्सल")} v={inr(s.reversals)} tone={s.reversals ? "red" : undefined} />
            <KV k={L("Adjustments", "समायोजन")} v={inr(s.adjustments)} />
            <KV k={L("Brought forward", "पिछला शेष")} v={inr(s.broughtForward)} />
            <KV k={L("Net to remit", "जमा करनी")} v={inr(s.net)} strong />
          </div>
        </Card>
        {meta?.carriedForward ? <Banner tone="gray" icon={ArrowRightLeft}>{L("Carried forward", "आगे बढ़ाया")} {inr(meta.carriedForward.amount)} – {meta.carriedForward.reason} ({userName(meta.carriedForward.by)}, {fmtDateTime(meta.carriedForward.at)})</Banner> : null}
        {pays.length ? (
          <Card>
            <SectionTitle>{L("Payments", "भुगतान")}</SectionTitle>
            {pays.map((x) => <Link key={x.id} href={`/admin/settlements/payment/?id=${x.id}`} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0"><Wallet className="size-4 text-blue" /><span className="flex-1">UTR {x.utr} · {x.status}<span className="block text-xs text-muted">{fmtDateTime(x.submittedAt)}</span></span><b>{inr(x.amount)}</b><ChevronRight className="size-4 text-muted" /></Link>)}
          </Card>
        ) : null}
        {s.status === "generated" ? (
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="outline" icon={BellRing} href={`/admin/settlements/remind/?p=${p.id}`}>{L("Send reminder", "रिमाइंडर भेजें")}</Btn>
            <Btn variant="outline" icon={ArrowRightLeft} href={`/admin/settlements/carry/?p=${p.id}&week=${s.weekKey}`}>{L("Carry forward", "आगे बढ़ाएँ")}</Btn>
          </div>
        ) : null}
        <SectionTitle>{L("Linked referrals", "जुड़े रेफ़रल")} ({refs.length})</SectionTitle>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {refs.map((r) => { const t = referralTotalsOf(r); return <Link key={r.id} href={`/admin/referral/?id=${r.id}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-canvas"><div className="min-w-0 flex-1"><div className="font-semibold">{r.id} · {r.customer.name}</div><div className="truncate text-xs text-muted">{r.lines.map((l) => `${l.serviceName} @${l.lockedRate}%`).join(", ")}{r.status === "cancelled" ? " · reversed" : ""}</div></div><div className="text-right text-xs"><div>{inr(r.amountCollected)}</div><div className="text-success">−{inr(t.commission)}</div></div></Link>; })}
          {entries.filter((e) => e.type === "reversal" || e.type === "adjustment").map((e) => <div key={e.id} className="flex justify-between px-4 py-2.5 text-sm"><span>{e.type === "reversal" ? L("Reversal", "रिवर्सल") : L("Adjustment", "समायोजन")}: {e.note}</span><b className="text-danger">{inr(e.amount)}</b></div>)}
        </div>
      </Screen>
    </Staff>
  );
}

export default function AdminStatement() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
