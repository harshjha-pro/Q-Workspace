"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { usePartner, serviceIcon } from "@/components/partner";
import { Banner, IconTile, Screen, SearchBox, inr } from "@/components/ui";
import { rateFor } from "@/lib/store/selectors";
import { commissionOn } from "@/lib/commission";

/** Screen 49 – My Service Rates */
export default function Rates() {
  const { db, partner, L, svcName, can } = usePartner();
  const [q, setQ] = useState("");
  const list = db.services.filter((s) => s.active && (svcName(s) + s.nameEn).toLowerCase().includes(q.toLowerCase()));
  const earn = can("view_earnings");
  return (
    <Screen title={L("My Service Rates", "मेरी सेवा दरें")} back="/partner/profile/">
      <SearchBox value={q} onChange={setQ} placeholder={L("Search service", "सेवा खोजें")} />
      <div className="card divide-y divide-line overflow-hidden p-0">
        {list.map((s) => {
          const r = rateFor(db, partner.id, s);
          return (
            <div key={s.id} className="flex items-center gap-3 px-4 py-3" data-testid={`rate-${s.id}`}>
              <IconTile icon={serviceIcon(s.category)} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{svcName(s)}</div>
                <div className="text-xs text-muted">{L("Service fee", "सेवा शुल्क")} {inr(s.serviceFee)} · {L("Govt", "सरकारी")} {inr(s.govtFee)}</div>
              </div>
              {earn ? <div className="text-right"><div className="font-bold text-green">{r.rate}%</div><div className="text-[11px] text-muted">{inr(commissionOn(s.serviceFee, r.rate))}</div></div> : null}
            </div>
          );
        })}
      </div>
      <Banner tone="orange" icon={Lock}>{L("Commission is calculated on the service fee only, never the government fee. The rate is locked when you submit a referral.", "कमीशन केवल सेवा शुल्क पर है, सरकारी शुल्क पर नहीं। रेफ़रल जमा करते समय दर लॉक हो जाती है।")}</Banner>
    </Screen>
  );
}
