"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { usePartner, serviceIcon } from "@/components/partner";
import { Banner, Btn, Chips, IconTile, Screen, SearchBox, inr, KV } from "@/components/ui";
import { rateFor, SOURCE_LABEL } from "@/lib/store/selectors";
import { commissionOn } from "@/lib/commission";

/** Screen 13 – Service Catalogue (read-only, with partner's own rate) */
export default function ServiceCatalogue() {
  const { db, partner, L, can } = usePartner();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | "RC" | "DL" | "Other">("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(
    () => db.services.filter((s) => s.active && (cat === "all" || s.category === cat) && `${s.nameEn} ${s.nameHi}`.toLowerCase().includes(q.toLowerCase())),
    [db.services, cat, q],
  );
  return (
    <Screen title={L("Services", "सेवाएँ")} back>
      <SearchBox value={q} onChange={setQ} placeholder={L("Search RTO services…", "आरटीओ सेवाएँ खोजें…")} />
      <Chips value={cat} onChange={setCat} options={[{ value: "all", label: L("All", "सभी") }, { value: "RC", label: "RC" }, { value: "DL", label: L("Licence", "लाइसेंस") }, { value: "Other", label: L("Other", "अन्य") }]} />
      <Banner tone="blue" icon={Info}>{L("Commission is calculated on the service fee only. Government fees are excluded.", "कमीशन केवल सेवा शुल्क पर है। सरकारी शुल्क शामिल नहीं।")}</Banner>
      <div className="space-y-3">
        {list.map((s) => {
          const { rate, source } = rateFor(db, partner.id, s);
          const earn = commissionOn(s.serviceFee, rate);
          const isOpen = open === s.id;
          return (
            <div key={s.id} className="card p-0">
              <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
                <IconTile icon={serviceIcon(s.category)} />
                <div className="flex-1">
                  <div className="font-semibold">{L(s.nameEn, s.nameHi)}</div>
                  <div className="text-xs text-muted">{inr(s.serviceFee)} {L("fee", "शुल्क")} · {L("You earn", "आप कमाएँगे")} <b className="text-success">{inr(earn)}</b> ({rate}%)</div>
                </div>
                <ChevronDown className={`size-4 text-muted transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen ? (
                <div className="border-t border-line px-4 pb-4 pt-2">
                  <KV k={L("Service fee", "सेवा शुल्क")} v={inr(s.serviceFee)} />
                  <KV k={L("Government fee", "सरकारी शुल्क")} v={inr(s.govtFee)} />
                  <KV k={L("Customer pays", "ग्राहक भुगतान")} v={inr(s.serviceFee + s.govtFee)} strong />
                  <KV k={L("Your commission", "आपका कमीशन")} v={`${inr(earn)} (${rate}%)`} tone="green" />
                  <KV k={L("Rate source", "दर स्रोत")} v={SOURCE_LABEL[source]} />
                  <KV k={L("Turnaround", "समय")} v={s.turnaround} />
                  <div className="mt-2 text-xs font-semibold text-muted">{L("Documents needed", "आवश्यक दस्तावेज़")}</div>
                  <ul className="mt-1 list-disc pl-5 text-sm">{s.docs.map((d) => <li key={d.id}>{L(d.name, d.nameHi)}{d.required ? "" : ` (${L("optional", "वैकल्पिक")})`}</li>)}</ul>
                  {can("create_referral") ? <Btn className="mt-3" block href={`/partner/new/?svc=${s.id}`}>{L("Refer this service", "इस सेवा का रेफ़रल करें")}</Btn> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </Screen>
  );
}
