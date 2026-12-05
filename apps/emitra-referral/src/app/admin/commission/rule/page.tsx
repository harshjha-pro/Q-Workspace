"use client";

import { Suspense } from "react";
import { CheckCircle2, Circle, Pencil } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Screen, SectionTitle, fmtDate, fmtDateTime, useParam } from "@/components/ui";
import { rateFor, rulesInForce } from "@/lib/store/selectors";

/** Screen 85 – Commission Rule Details (rate source chain + history) */
function Inner() {
  const { db, L, userName } = useAdmin();
  const pid = useParam("p");
  const sid = useParam("s");
  const p = db.partners.find((x) => x.id === pid);
  const svc = db.services.find((x) => x.id === sid) ?? db.services[0];
  if (!p) return <Screen title="Rule" back="/admin/commission/"><Banner tone="red">Partner not found</Banner></Screen>;
  const now = Date.now();
  const inForce = rulesInForce(db.rules, now);
  const ps = inForce.find((r) => r.partnerId === p.id && r.serviceId === svc.id);
  const pa = inForce.find((r) => r.partnerId === p.id && r.serviceId === null);
  const res = rateFor(db, p.id, svc, now);
  const chain = [
    { key: "partner_service", en: "Partner + service override", hi: "पार्टनर + सेवा ओवरराइड", v: ps?.rate },
    { key: "partner", en: "Partner override", hi: "पार्टनर ओवरराइड", v: pa?.rate },
    { key: "service_default", en: "Service default", hi: "सेवा डिफ़ॉल्ट", v: svc.defaultRate ?? undefined },
    { key: "global", en: "Global default", hi: "वैश्विक डिफ़ॉल्ट", v: db.settings.defaultCommissionRate },
  ];
  const history = db.rules.filter((r) => r.partnerId === p.id && (r.serviceId === svc.id || r.serviceId === null)).sort((a, b) => b.createdAt - a.createdAt);
  const used = db.referrals.filter((r) => r.partnerId === p.id && r.lines.some((l) => l.serviceId === svc.id)).slice(-5);
  return (
    <Staff p="settings" what="commission rules">
      <Screen title={L("Rule Details", "नियम विवरण")} back="/admin/commission/matrix/" sub={`${p.centreName} · ${svc.nameEn}`}>
        <Card className="text-center"><div className="text-sm text-muted">{L("Effective rate today", "आज की प्रभावी दर")}</div><div className="text-4xl font-bold text-navy" data-testid="effective-rate">{res.rate}%</div></Card>
        <Card>
          <SectionTitle>{L("Rate source (highest priority first)", "दर स्रोत (उच्च प्राथमिकता पहले)")}</SectionTitle>
          <ol className="mt-2 space-y-2">
            {chain.map((c, i) => {
              const win = c.key === res.source;
              return (
                <li key={c.key} className={`flex items-center gap-3 rounded-xl p-2.5 ${win ? "bg-emerald-50 ring-1 ring-green" : ""}`}>
                  {win ? <CheckCircle2 className="size-5 text-green" /> : <Circle className="size-5 text-line" />}
                  <span className="flex-1 text-sm">{i + 1}. {L(c.en, c.hi)}</span>
                  <b className={c.v == null ? "text-muted" : ""}>{c.v == null ? L("not set", "सेट नहीं") : `${c.v}%`}</b>
                </li>
              );
            })}
          </ol>
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="outline" icon={Pencil} href={`/admin/commission/edit/?p=${p.id}&s=${svc.id}`}>{L("Service rate", "सेवा दर")}</Btn>
          <Btn variant="outline" icon={Pencil} href={`/admin/commission/edit/?p=${p.id}`}>{L("Partner rate", "पार्टनर दर")}</Btn>
        </div>
        <Card>
          <SectionTitle>{L("Rule history", "नियम इतिहास")}</SectionTitle>
          {history.length ? history.map((r) => <div key={r.id} className="border-b border-line py-2 text-sm last:border-0"><b>{r.rate}%</b> · {r.serviceId ? L("this service", "यह सेवा") : L("all services", "सभी सेवाएँ")} · {L("from", "से")} {fmtDate(r.effectiveFrom)}{r.effectiveFrom > now ? ` (${L("scheduled", "निर्धारित")})` : ""}<div className="text-xs text-muted">{userName(r.by)} · {fmtDateTime(r.createdAt)}</div></div>) : <p className="text-sm text-muted">{L("No overrides – inherits defaults", "कोई ओवरराइड नहीं – डिफ़ॉल्ट लागू")}</p>}
        </Card>
        {used.length ? <Card><SectionTitle>{L("Locked on recent referrals", "हाल के रेफ़रल पर लॉक दर")}</SectionTitle>{used.map((r) => { const l = r.lines.find((x) => x.serviceId === svc.id)!; return <div key={r.id} className="flex justify-between py-1 text-sm"><span>{r.id}</span><b>{l.lockedRate}%</b></div>; })}</Card> : null}
      </Screen>
    </Staff>
  );
}

export default function Rule() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
