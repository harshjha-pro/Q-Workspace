"use client";

import { useMemo, useState } from "react";
import { usePartner, Perm } from "@/components/partner";
import { HistoryNav } from "@/components/history";
import { HBars, DataTable, SERIES } from "@/components/charts";
import { Card, Chips, Screen, inr } from "@/components/ui";
import { DAY } from "@/lib/store/selectors";

/** Screen 46 – Business by Service */
function Inner() {
  const { refs, db, L, svcName } = usePartner();
  const [p, setP] = useState<"30" | "90" | "365">("90");
  const rows = useMemo(() => {
    const since = Date.now() - Number(p) * DAY;
    const map = new Map<string, { count: number; fees: number }>();
    for (const r of refs) {
      if (r.submittedAt < since || r.status === "draft") continue;
      for (const l of r.lines) {
        const x = map.get(l.serviceId) ?? { count: 0, fees: 0 };
        x.count++;
        x.fees += l.serviceFee;
        map.set(l.serviceId, x);
      }
    }
    return [...map.entries()].map(([id, v]) => ({ id, name: svcName(db.services.find((s) => s.id === id)) || id, ...v })).sort((a, b) => b.count - a.count);
  }, [refs, p, db.services, svcName]);
  return (
    <Screen title={L("Business by Service", "सेवा अनुसार व्यवसाय")} back="/partner/money/">
      <HistoryNav />
      <Chips value={p} onChange={setP} options={[{ value: "30", label: L("30 days", "30 दिन") }, { value: "90", label: L("90 days", "90 दिन") }, { value: "365", label: L("1 year", "1 वर्ष") }]} />
      <Card>
        <div className="mb-3 text-sm font-semibold">{L("Referral volume", "रेफ़रल संख्या")}</div>
        <HBars items={rows.map((r) => ({ label: r.name, value: r.count }))} />
      </Card>
      <Card>
        <div className="mb-3 text-sm font-semibold">{L("Service fees", "सेवा शुल्क")}</div>
        <HBars color={SERIES[1]} items={rows.map((r) => ({ label: r.name, value: r.fees }))} format={(v) => inr(v)} />
        <DataTable head={["Service", "Referrals", "Fees (₹)"]} rows={rows.map((r) => [r.name, r.count, r.fees / 100])} />
      </Card>
      {!rows.length ? <p className="text-center text-sm text-muted">{L("No referrals in this period.", "इस अवधि में कोई रेफ़रल नहीं।")}</p> : null}
    </Screen>
  );
}

export default function Services() {
  return <Perm p="view_analytics" what="business history"><Inner /></Perm>;
}
