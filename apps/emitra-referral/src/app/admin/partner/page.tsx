"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Phone, MapPin, CheckCircle2, AlertCircle, BarChart3, FileCheck, Landmark, Percent, Ban, Users, ChevronRight, MessageCircle } from "lucide-react";
import { useDues, Staff, PartnerStatusPill, AdminRefRow } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { StatementPill } from "@/components/money";
import { Banner, Btn, Card, Field, KV, Modal, Pill, Screen, Stat, Tabs, TextArea, fmtDate, fmtDateTime, inr, toast, weekRange } from "@/components/ui";
import { DAY, rateFor, SOURCE_LABEL, statementsFor } from "@/lib/store/selectors";

type Tab = "overview" | "referrals" | "statements" | "rates" | "kyc" | "activity";

/** Screen 72 – Partner Profile (overview, referrals, statements, rates, KYC and activity tabs) */
function Inner() {
  const { db, p, act, L, userName } = useAdminPartner();
  const sp = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>((sp.get("tab") as Tab) || "overview");
  const [ask, setAsk] = useState(false);
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState<string[]>([]);
  const dues = useDues();
  const refs = useMemo(() => (p ? db.referrals.filter((r) => r.partnerId === p.id).sort((a, b) => b.submittedAt - a.submittedAt) : []), [db.referrals, p]);
  const stmts = useMemo(() => (p ? statementsFor(db, p.id).reverse() : []), [db, p]);
  if (!p) return <PartnerNotFound />;
  const d = dues.find((x) => x.p.id === p.id);
  const pending = p.status === "pending_review" || p.status === "needs_info";
  const last30 = refs.filter((r) => r.submittedAt > Date.now() - 30 * DAY);
  const audit = db.audit.filter((a) => a.entityId === p.id || (a.entity === "partner" && a.detail.includes(p.centreName))).slice(0, 50);
  const change = (t: Tab) => { setTab(t); router.replace(`/admin/partner/?id=${p.id}&tab=${t}`); };
  return (
    <Screen title={p.centreName} back="/admin/partners/" sub={`${p.code} · ${p.city}`}>
      <Card>
        <div className="flex items-start justify-between gap-2"><div><div className="text-sm text-muted">{L("Owner", "मालिक")}</div><div className="font-semibold">{p.ownerName}</div></div><PartnerStatusPill p={p} /></div>
        <div className="mt-2 space-y-1 text-sm">
          <a href={`tel:${p.ownerMobile}`} className="flex items-center gap-2"><Phone className="size-4 text-blue" />+91 {p.ownerMobile}</a>
          <div className="flex items-center gap-2"><MapPin className="size-4 text-blue" />{p.address}</div>
        </div>
        {p.statusReason ? <div className="mt-2"><Banner tone={p.status === "suspended" ? "red" : "orange"}>{p.statusReason}{p.missingInfo?.length ? ` – ${p.missingInfo.join(", ")}` : ""}</Banner></div> : null}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Btn variant="outline" className="min-h-10" icon={Phone} href={`tel:${p.ownerMobile}`}>{L("Call", "कॉल")}</Btn>
          <Btn variant="outline" className="min-h-10" icon={MessageCircle} href={`https://wa.me/91${p.ownerMobile}`}>WhatsApp</Btn>
        </div>
      </Card>
      {pending ? (
        <Card className="border-amber-200 bg-amber-50">
          <div className="text-sm font-semibold">{L("Onboarding review", "ऑनबोर्डिंग समीक्षा")}</div>
          <div className="text-xs text-muted">KYC: {p.kyc.map((k) => `${k.name} (${k.status})`).join(", ")}</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Btn variant="outline" icon={AlertCircle} onClick={() => setAsk(true)}>{L("Request info", "जानकारी माँगें")}</Btn>
            <Btn icon={CheckCircle2} onClick={() => { act.setPartnerStatus(p.id, "active", "Approved"); act.updatePartner(p.id, (x) => { x.kyc.forEach((k) => { if (k.status === "uploaded") k.status = "verified"; }); x.bank.verified = true; }, "KYC verified on approval"); toast(L("Partner approved", "पार्टनर स्वीकृत")); }} data-testid="approve-partner">{L("Approve", "स्वीकारें")}</Btn>
          </div>
        </Card>
      ) : null}
      <Tabs value={tab} onChange={change} options={[{ value: "overview", label: L("Overview", "सारांश") }, { value: "referrals", label: L("Referrals", "रेफ़रल") }, { value: "statements", label: L("Statements", "स्टेटमेंट") }, { value: "rates", label: L("Rates", "दरें") }, { value: "kyc", label: "KYC" }, { value: "activity", label: L("Activity", "गतिविधि") }]} />
      {tab === "overview" ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Stat label={L("Referrals (30d)", "रेफ़रल (30 दिन)")} value={last30.length} />
            <Stat tone="green" label={L("Completed (30d)", "पूर्ण (30 दिन)")} value={last30.filter((r) => r.completedAt).length} />
            <Stat tone="orange" label={L("Outstanding", "बकाया")} value={inr(d?.total ?? 0)} sub={d?.overdue.length ? `${d.maxDaysOverdue} ${L("days overdue", "दिन बकाया")}` : undefined} />
            <Stat tone="purple" label={L("Total referrals", "कुल रेफ़रल")} value={refs.length} />
          </div>
          <div className="card divide-y divide-line overflow-hidden p-0">
            {[
              { href: `/admin/partner/performance/?id=${p.id}`, icon: BarChart3, en: "Performance", hi: "प्रदर्शन" },
              { href: `/admin/partner/kyc/?id=${p.id}`, icon: FileCheck, en: "KYC", hi: "KYC" },
              { href: `/admin/partner/bank/?id=${p.id}`, icon: Landmark, en: "Bank / UPI", hi: "बैंक / UPI" },
              { href: `/admin/partner/commission/?id=${p.id}`, icon: Percent, en: "Commission", hi: "कमीशन" },
              { href: `/admin/partner/users/?id=${p.id}`, icon: Users, en: "Sub-users", hi: "सब-यूज़र" },
              { href: `/admin/partner/status/?id=${p.id}`, icon: Ban, en: p.status === "active" ? "Suspend partner" : "Access status", hi: p.status === "active" ? "पार्टनर निलंबित करें" : "पहुँच स्थिति" },
            ].map((x) => <Link key={x.href} href={x.href} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-canvas"><x.icon className="size-4 text-blue" /><span className="flex-1">{L(x.en, x.hi)}</span><ChevronRight className="size-4 text-muted" /></Link>)}
          </div>
          <div className="text-center text-xs text-muted">{L("Partner since", "पार्टनर कब से")} {fmtDate(p.createdAt)}</div>
        </>
      ) : null}
      {tab === "referrals" ? (refs.length ? <div className="card divide-y divide-line overflow-hidden p-0">{refs.slice(0, 50).map((r) => <AdminRefRow key={r.id} r={r} />)}</div> : <p className="text-center text-sm text-muted">{L("No referrals yet", "अभी कोई रेफ़रल नहीं")}</p>) : null}
      {tab === "statements" ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {stmts.length ? stmts.slice(0, 30).map((s) => (
            <Link key={s.weekKey} href={`/admin/settlements/statement/?p=${p.id}&week=${s.weekKey}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-canvas">
              <span>{weekRange(s.weekStart, s.weekEnd)}<span className="block text-xs text-muted">{s.referralCount} {L("referrals", "रेफ़रल")}</span></span>
              <span className="text-right"><b>{inr(s.net)}</b><span className="block"><StatementPill s={s} /></span></span>
            </Link>
          )) : <p className="p-4 text-center text-sm text-muted">{L("No statements yet", "अभी कोई स्टेटमेंट नहीं")}</p>}
        </div>
      ) : null}
      {tab === "rates" ? (
        <>
          <div className="card divide-y divide-line overflow-hidden p-0">
            {db.services.filter((s) => s.active).map((s) => { const r = rateFor(db, p.id, s); return <div key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm"><span>{s.nameEn}</span><span className="text-right"><b>{r.rate}%</b><span className="block text-[11px] text-muted">{SOURCE_LABEL[r.source]}</span></span></div>; })}
          </div>
          <Btn variant="outline" block href={`/admin/partner/commission/?id=${p.id}`}>{L("Edit commission", "कमीशन बदलें")}</Btn>
        </>
      ) : null}
      {tab === "kyc" ? (
        <>
          <Card>{p.kyc.map((k) => <KV key={k.key} k={k.name} v={<Pill tone={k.status === "verified" ? "green" : k.status === "uploaded" ? "blue" : "orange"}>{k.status}</Pill>} />)}</Card>
          <Btn variant="outline" block href={`/admin/partner/kyc/?id=${p.id}`}>{L("Review KYC", "KYC समीक्षा")}</Btn>
        </>
      ) : null}
      {tab === "activity" ? (
        <Card>
          {p.statusHistory.slice().reverse().map((h, i) => <div key={i} className="border-b border-line py-2 text-sm last:border-0"><b>{h.status.replace("_", " ")}</b>{h.reason ? ` – ${h.reason}` : ""}<div className="text-xs text-muted">{userName(h.by)} · {fmtDateTime(h.at)}</div></div>)}
          {audit.map((a) => <div key={a.id} className="border-b border-line py-2 text-sm last:border-0">{a.detail}<div className="text-xs text-muted">{userName(a.actor)} · {fmtDateTime(a.at)}</div></div>)}
        </Card>
      ) : null}
      <Modal open={ask} onClose={() => setAsk(false)} title={L("Request more information", "अधिक जानकारी माँगें")}>
        <div className="space-y-2">
          {["Shop licence copy", "PAN card", "Cancelled cheque", "Centre photo", "Address proof"].map((m) => <label key={m} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[#0b2a5b]" checked={missing.includes(m)} onChange={(e) => setMissing(e.target.checked ? [...missing, m] : missing.filter((x) => x !== m))} />{m}</label>)}
          <Field label={L("Message to partner", "पार्टनर को संदेश")} required><TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <Btn block disabled={!missing.length && reason.trim().length < 5} onClick={() => { act.setPartnerStatus(p.id, "needs_info", reason.trim() || "Please provide the missing information", missing); setAsk(false); toast(L("Partner notified", "पार्टनर को सूचित किया")); }}>{L("Send request", "अनुरोध भेजें")}</Btn>
        </div>
      </Modal>
    </Screen>
  );
}

export default function PartnerProfile() {
  return <Staff p="partners" what="partner profiles"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
