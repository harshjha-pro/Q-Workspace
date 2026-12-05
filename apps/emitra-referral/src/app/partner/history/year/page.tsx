"use client";

import { useMemo } from "react";
import { usePartner, Perm } from "@/components/partner";
import { HistoryNav, rupeeAxis } from "@/components/history";
import { BarChart, LineChart, DataTable } from "@/components/charts";
import { Card, Screen, inr } from "@/components/ui";
import { lastMonths, monthLabel, monthStats } from "@/lib/store/selectors";

/** Screen 45 – Yearly Business History (12 months vs previous year) */
function Inner() {
  const { refs, L, can } = usePartner();
  const data = useMemo(() => {
    const months = lastMonths(12);
    const prevKey = (k: string) => `${Number(k.slice(0, 4)) - 1}${k.slice(4)}`;
    const cur = months.map((k) => monthStats(refs, k));
    const prev = months.map((k) => monthStats(refs, prevKey(k)));
    return { months, cur, prev };
  }, [refs]);
  const sum = (a: { fees: number; referrals: number; commission: number }[], k: "fees" | "referrals" | "commission") => a.reduce((t, x) => t + x[k], 0);
  const labels = data.months.map((k) => monthLabel(k));
  const tot = { refs: sum(data.cur, "referrals"), fees: sum(data.cur, "fees"), com: sum(data.cur, "commission"), prevRefs: sum(data.prev, "referrals"), prevFees: sum(data.prev, "fees") };
  const pct = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%` : "—");
  return (
    <Screen title={L("Yearly History", "वार्षिक इतिहास")} back="/partner/money/">
      <HistoryNav />
      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="p-3"><div className="text-xs text-muted">{L("Referrals", "रेफ़रल")}</div><div className="text-lg font-bold">{tot.refs}</div><div className="text-[11px] text-muted">{pct(tot.refs, tot.prevRefs)} {L("YoY", "वर्ष")}</div></Card>
        <Card className="p-3"><div className="text-xs text-muted">{L("Fees", "शुल्क")}</div><div className="text-lg font-bold">{inr(tot.fees).replace(".00", "")}</div><div className="text-[11px] text-muted">{pct(tot.fees, tot.prevFees)} {L("YoY", "वर्ष")}</div></Card>
        {can("view_earnings") ? <Card className="p-3"><div className="text-xs text-muted">{L("Commission", "कमीशन")}</div><div className="text-lg font-bold">{inr(tot.com).replace(".00", "")}</div></Card> : null}
      </div>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Referrals: last 12 months vs previous year", "रेफ़रल: पिछले 12 माह बनाम पिछला वर्ष")}</div>
        <BarChart title="Referrals by month, this year vs previous year" labels={labels} series={[{ name: L("Last 12 months", "पिछले 12 माह"), values: data.cur.map((x) => x.referrals) }, { name: L("Year before", "उससे पहले का वर्ष"), values: data.prev.map((x) => x.referrals) }]} />
        <DataTable head={["Month", "Referrals", "Previous year"]} rows={data.months.map((k, i) => [monthLabel(k, "long"), data.cur[i].referrals, data.prev[i].referrals])} />
      </Card>
      <Card>
        <div className="mb-1 text-sm font-semibold">{L("Service fees by month", "माहवार सेवा शुल्क")}</div>
        <LineChart title="Service fees by month" labels={labels} series={[{ name: L("Service fees", "सेवा शुल्क"), values: data.cur.map((x) => x.fees / 100) }, ...(can("view_earnings") ? [{ name: L("Commission", "कमीशन"), values: data.cur.map((x) => x.commission / 100) }] : [])]} format={rupeeAxis} />
        <DataTable head={["Month", "Fees (₹)", "Commission (₹)"]} rows={data.months.map((k, i) => [monthLabel(k, "long"), data.cur[i].fees / 100, can("view_earnings") ? data.cur[i].commission / 100 : "—"])} />
      </Card>
    </Screen>
  );
}

export default function Year() {
  return <Perm p="view_analytics" what="business history"><Inner /></Perm>;
}
