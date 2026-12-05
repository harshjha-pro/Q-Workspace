"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Info, Trash2 } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Chips, Field, Input, Modal, Screen, fmtDate, inr, toast, useParam } from "@/components/ui";
import { rateFor, rulesInForce, SOURCE_LABEL } from "@/lib/store/selectors";
import { commissionOn, resolveRate } from "@/lib/commission";
import { weekOf, addDays } from "@/lib/week";

/** Screen 84 – Edit Commission Rate (inline edit, effective rule preview, confirmation) */
function Inner() {
  const { db, act, L } = useAdmin();
  const router = useRouter();
  const pid = useParam("p");
  const sid = useParam("s");
  const p = db.partners.find((x) => x.id === pid);
  const svc = sid ? db.services.find((x) => x.id === sid) : undefined;
  const now = Date.now();
  const inForce = rulesInForce(db.rules, now);
  const existing = inForce.find((r) => r.partnerId === pid && r.serviceId === (sid ?? null));
  const current = svc ? rateFor(db, pid!, svc, now) : { rate: existing?.rate ?? db.settings.defaultCommissionRate, source: existing ? ("partner" as const) : ("global" as const) };
  const [rate, setRate] = useState(String(existing?.rate ?? current.rate));
  const [when, setWhen] = useState<"now" | "monday" | "date">("now");
  const [date, setDate] = useState("");
  const [confirm, setConfirm] = useState(false);
  if (!p) return <Screen title="Commission" back="/admin/commission/matrix/"><Banner tone="red">Partner not found</Banner></Screen>;
  const n = Number(rate);
  const valid = rate !== "" && n >= 0 && n <= 100;
  const from = when === "now" ? now : when === "monday" ? addDays(weekOf(new Date(now)).end, 0).getTime() : date ? new Date(`${date}T00:00:00+05:30`).getTime() : NaN;
  // Preview: which rate each service would resolve to after this change.
  const preview = (sid ? [svc!] : db.services.filter((s) => s.active)).map((s) => {
    const rules = [...inForce.filter((r) => !(r.partnerId === p.id && r.serviceId === (sid ?? null))), { partnerId: p.id, serviceId: sid ?? null, rate: n }];
    const after = resolveRate(p.id, { id: s.id, defaultCommissionRate: s.defaultRate }, rules, db.settings.defaultCommissionRate);
    return { s, before: rateFor(db, p.id, s, now), after };
  });
  const save = () => {
    act.saveRule({ partnerId: p.id, serviceId: sid ?? null, rate: n, effectiveFrom: from });
    toast(L("Commission rule saved – partner notified", "कमीशन नियम सहेजा – पार्टनर को सूचित"));
    router.replace(`/admin/commission/rule/?p=${p.id}${sid ? `&s=${sid}` : ""}`);
  };
  return (
    <Staff p="settings" what="commission rates">
      <Screen title={L("Edit Commission", "कमीशन बदलें")} back="/admin/commission/matrix/" sub={`${p.centreName} · ${svc?.nameEn ?? L("All services", "सभी सेवाएँ")}`}>
        <Card>
          <div className="text-sm text-muted">{L("Currently", "वर्तमान")}: <b className="text-ink">{current.rate}%</b> ({SOURCE_LABEL[current.source]})</div>
          <Field label={sid ? L("Partner + service rate (%)", "पार्टनर + सेवा दर (%)") : L("Partner rate for all services (%)", "सभी सेवाओं के लिए पार्टनर दर (%)")}>
            <Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} className="text-xl font-bold" data-testid="rule-rate" />
          </Field>
          <div className="mt-3 text-sm font-medium">{L("Effective from", "कब से लागू")}</div>
          <Chips value={when} onChange={setWhen} options={[{ value: "now", label: L("Immediately", "तुरंत") }, { value: "monday", label: L("Next Monday", "अगले सोमवार") }, { value: "date", label: L("Pick date", "तिथि चुनें") }]} />
          {when === "date" ? <Input type="date" className="mt-2" value={date} onChange={(e) => setDate(e.target.value)} /> : null}
        </Card>
        {valid ? (
          <Card>
            <div className="mb-2 text-sm font-semibold">{L("Effective rule preview", "प्रभावी नियम पूर्वावलोकन")}</div>
            {preview.map(({ s, before, after }) => (
              <div key={s.id} className="flex items-center justify-between border-b border-line py-1.5 text-sm last:border-0">
                <span className="truncate">{s.nameEn}</span>
                <span className="flex items-center gap-1.5"><span className="text-muted">{before.rate}%</span><ArrowRight className="size-3" /><b className={after.rate !== before.rate ? "text-blue" : ""}>{after.rate}%</b><span className="text-[10px] text-muted">({inr(commissionOn(s.serviceFee, after.rate))})</span></span>
              </div>
            ))}
            {!sid ? <p className="mt-2 text-xs text-muted">{L("Services with a partner + service override keep that override.", "पार्टनर + सेवा ओवरराइड वाली सेवाएँ वही रहेंगी।")}</p> : null}
          </Card>
        ) : null}
        <Banner tone="blue" icon={Info}>{L("Applies to referrals submitted after the effective date. Referrals already submitted keep their locked rate.", "प्रभावी तिथि के बाद जमा रेफ़रल पर लागू। पहले जमा रेफ़रल की दर लॉक रहेगी।")}</Banner>
        <Btn block disabled={!valid || Number.isNaN(from)} onClick={() => setConfirm(true)} data-testid="rule-save">{L("Review & save", "समीक्षा करें और सहेजें")}</Btn>
        {existing ? <Btn variant="danger-outline" block icon={Trash2} onClick={() => { act.removeRule(p.id, sid ?? null); toast(L("Override removed – rate is inherited again", "ओवरराइड हटाया – दर फिर विरासत में")); router.replace("/admin/commission/matrix/"); }}>{L("Remove override", "ओवरराइड हटाएँ")}</Btn> : null}
        <Link href={`/admin/commission/rule/?p=${p.id}${sid ? `&s=${sid}` : ""}`} className="block text-center text-sm font-semibold text-blue">{L("View rule details & history", "नियम विवरण और इतिहास")} ›</Link>
        <Modal open={confirm} onClose={() => setConfirm(false)} title={L("Confirm commission change", "कमीशन बदलाव की पुष्टि")}>
          <p className="text-sm">{p.centreName} · {svc?.nameEn ?? L("All services", "सभी सेवाएँ")}</p>
          <p className="mt-1 text-lg font-bold">{current.rate}% → {n}%</p>
          <p className="text-sm text-muted">{L("Effective", "प्रभावी")} {when === "now" ? L("immediately", "तुरंत") : fmtDate(from)}. {L("The partner will be notified.", "पार्टनर को सूचित किया जाएगा।")}</p>
          <Btn block className="mt-4" onClick={save} data-testid="rule-confirm">{L("Confirm", "पुष्टि करें")}</Btn>
        </Modal>
      </Screen>
    </Staff>
  );
}

export default function EditRate() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
