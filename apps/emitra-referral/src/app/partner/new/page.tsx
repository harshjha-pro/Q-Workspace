"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ShieldAlert } from "lucide-react";
import { usePartner, serviceIcon, Perm } from "@/components/partner";
import { Banner, Btn, Chips, IconTile, Screen, SearchBox, inr } from "@/components/ui";
import { rateFor, outstandingFor } from "@/lib/store/selectors";
import { commissionOn } from "@/lib/commission";
import { stepUrl } from "@/components/wizard";

/** Screen 14 – Select Services (one or many for one customer) */
function Inner() {
  const { db, partner, act, L } = usePartner();
  const router = useRouter();
  const sp = useSearchParams();
  const draftId = sp.get("d");
  const draft = db.drafts.find((d) => d.id === draftId);
  const [sel, setSel] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | "RC" | "DL" | "Other">("all");
  useEffect(() => {
    if (draft) setSel(draft.serviceIds);
    else if (sp.get("svc")) setSel([sp.get("svc")!]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);
  const list = useMemo(() => db.services.filter((s) => s.active && (cat === "all" || s.category === cat) && `${s.nameEn} ${s.nameHi}`.toLowerCase().includes(q.toLowerCase())), [db.services, cat, q]);
  const out = outstandingFor(db, partner.id);
  const blocked = (db.settings.pauseReferralsWhenOverdue || partner.pauseWhenOverdue) && out.overdue.length > 0;
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const cont = () => {
    const id = draft?.id ?? act.createDraft(partner.id);
    act.updateDraft(id, (d) => {
      d.serviceIds = sel;
      for (const k of Object.keys(d.info)) if (!sel.includes(k)) delete d.info[k];
    });
    router.push(stepUrl("customer", id));
  };
  const total = sel.reduce((a, id) => {
    const s = db.services.find((x) => x.id === id)!;
    return { fee: a.fee + s.serviceFee, earn: a.earn + commissionOn(s.serviceFee, rateFor(db, partner.id, s).rate) };
  }, { fee: 0, earn: 0 });
  return (
    <Screen title={L("New Referral", "नया रेफ़रल")} back="/partner/" sub={draft ? L("Editing draft", "ड्राफ़्ट संपादन") : L("Step 1 of 7 · Select services", "चरण 1/7 · सेवाएँ चुनें")}
      footer={<Btn block disabled={!sel.length || blocked} onClick={cont} data-testid="services-continue">{L("Continue", "आगे बढ़ें")}{sel.length ? ` · ${sel.length} ${L("selected", "चुनी")}` : ""}</Btn>}>
      {blocked ? <Banner tone="red" icon={ShieldAlert}>{L("New referrals are paused because your settlement is overdue. Please pay to continue.", "आपका सेटलमेंट बकाया है, इसलिए नए रेफ़रल रुके हैं। जारी रखने के लिए भुगतान करें।")}</Banner> : null}
      <SearchBox value={q} onChange={setQ} placeholder={L("Search RTO services…", "आरटीओ सेवाएँ खोजें…")} />
      <Chips value={cat} onChange={setCat} options={[{ value: "all", label: L("All", "सभी") }, { value: "RC", label: "RC" }, { value: "DL", label: L("Licence", "लाइसेंस") }, { value: "Other", label: L("Other", "अन्य") }]} />
      <p className="text-xs text-muted">{L("Select one or more services for the same customer.", "एक ही ग्राहक के लिए एक या अधिक सेवाएँ चुनें।")}</p>
      <div className="space-y-3">
        {list.map((s) => {
          const on = sel.includes(s.id);
          const { rate } = rateFor(db, partner.id, s);
          return (
            <button key={s.id} onClick={() => toggle(s.id)} aria-pressed={on} data-testid={`svc-${s.id}`} className={`card flex w-full items-center gap-3 p-4 text-left ${on ? "border-green ring-2 ring-green/30" : ""}`}>
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 ${on ? "border-green bg-green text-white" : "border-line"}`}>{on ? <Check className="size-4" /> : null}</span>
              <IconTile icon={serviceIcon(s.category)} size="sm" />
              <span className="flex-1">
                <span className="block font-semibold">{L(s.nameEn, s.nameHi)}</span>
                <span className="block text-xs text-muted">{inr(s.serviceFee)} {L("fee", "शुल्क")} · {L("You earn", "आप कमाएँगे")} {inr(commissionOn(s.serviceFee, rate))} ({rate}%)</span>
              </span>
            </button>
          );
        })}
      </div>
      {sel.length ? <Banner tone="green">{L("Service fees", "सेवा शुल्क")}: <b>{inr(total.fee)}</b> · {L("Your commission", "आपका कमीशन")}: <b>{inr(total.earn)}</b></Banner> : null}
    </Screen>
  );
}

export default function SelectServices() {
  return <Perm p="create_referral" what={"create referrals"}><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
