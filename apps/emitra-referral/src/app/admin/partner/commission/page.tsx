"use client";

import Link from "next/link";
import { Suspense } from "react";
import { Pencil, Info } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { Banner, Card, Pill, Screen, SectionTitle, fmtDate } from "@/components/ui";
import { rateFor, rulesInForce, SOURCE_LABEL } from "@/lib/store/selectors";

/** Screen 76 – Partner Commission (partner-level rate and service overrides) */
function Inner() {
  const { db, p, L } = useAdminPartner();
  if (!p) return <PartnerNotFound />;
  const now = Date.now();
  const inForce = rulesInForce(db.rules, now);
  const own = inForce.find((r) => r.partnerId === p.id && r.serviceId === null);
  const upcoming = db.rules.filter((r) => r.partnerId === p.id && r.effectiveFrom > now);
  return (
    <Staff p="settings" what="commission settings">
      <Screen title={L("Partner Commission", "पार्टनर कमीशन")} back={`/admin/partner/?id=${p.id}`} sub={p.centreName}>
        <Link href={`/admin/commission/edit/?p=${p.id}`} className="card flex items-center gap-3 p-4" data-testid="partner-rate">
          <div className="flex-1"><div className="text-sm text-muted">{L("Partner-level rate (all services)", "पार्टनर दर (सभी सेवाएँ)")}</div><div className="text-2xl font-bold">{own ? `${own.rate}%` : `${db.settings.defaultCommissionRate}%`}</div><div className="text-xs text-muted">{own ? L("Partner override", "पार्टनर ओवरराइड") : L("Inherits global default", "वैश्विक डिफ़ॉल्ट")}</div></div>
          <Pencil className="size-5 text-blue" />
        </Link>
        <SectionTitle>{L("Service rates", "सेवा दरें")}</SectionTitle>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {db.services.filter((s) => s.active).map((s) => {
            const r = rateFor(db, p.id, s, now);
            return (
              <Link key={s.id} href={`/admin/commission/edit/?p=${p.id}&s=${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid={`prate-${s.id}`}>
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{s.nameEn}</div><Pill tone={r.source === "partner_service" ? "green" : r.source === "partner" ? "purple" : r.source === "service_default" ? "blue" : "gray"}>{SOURCE_LABEL[r.source]}</Pill></div>
                <b>{r.rate}%</b><Pencil className="size-4 text-muted" />
              </Link>
            );
          })}
        </div>
        {upcoming.length ? <Card><SectionTitle>{L("Scheduled changes", "निर्धारित बदलाव")}</SectionTitle>{upcoming.map((u) => <div key={u.id} className="text-sm">{u.serviceId ? db.services.find((s) => s.id === u.serviceId)?.nameEn : L("All services", "सभी सेवाएँ")} → <b>{u.rate}%</b> {L("from", "से")} {fmtDate(u.effectiveFrom)}</div>)}</Card> : null}
        <Banner tone="blue" icon={Info}>{L("Priority: partner + service → partner → service default → global. Changes apply only to new referrals; submitted ones keep their locked rate.", "प्राथमिकता: पार्टनर + सेवा → पार्टनर → सेवा डिफ़ॉल्ट → वैश्विक। बदलाव केवल नए रेफ़रल पर लागू होते हैं।")}</Banner>
      </Screen>
    </Staff>
  );
}

export default function PartnerCommission() {
  return <Staff p="partners" what="partner commission"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
