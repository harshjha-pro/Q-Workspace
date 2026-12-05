"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Wallet, Percent, AlertTriangle, CheckCircle2, ChevronRight, ListChecks, ShieldCheck, BellRing, Settings, Undo2, CalendarClock } from "lucide-react";
import { useAdmin, useDues, Staff } from "@/components/admin";
import { BarChart, DataTable } from "@/components/charts";
import { rupeeAxis } from "@/components/history";
import { Card, Chips, Screen, Stat, inrShort } from "@/components/ui";

/** Screen 91 – Admin Settlement Dashboard */
export default function SettlementDashboard() {
  const { db, L } = useAdmin();
  const dues = useDues();
  const [p, setP] = useState<"4" | "13" | "52">("13");
  const weeks = Number(p);
  const data = useMemo(() => {
    const all = dues.flatMap((d) => d.statements);
    const keys = [...new Set(all.map((s) => s.weekKey))].sort().slice(-weeks);
    const of = (k: string) => all.filter((s) => s.weekKey === k);
    return keys.map((k) => ({
      k,
      collected: of(k).reduce((a, s) => a + s.collected, 0),
      commission: of(k).reduce((a, s) => a + s.commission, 0),
      settled: of(k).filter((s) => s.status === "settled" || s.status === "verified").reduce((a, s) => a + Math.max(0, s.net), 0),
    }));
  }, [dues, weeks]);
  const sum = (k: "collected" | "commission" | "settled") => data.reduce((a, x) => a + x[k], 0);
  const outstanding = dues.reduce((a, d) => a + d.total, 0);
  const overdue = dues.reduce((a, d) => a + d.overdueTotal, 0);
  const toVerify = db.payments.filter((x) => x.status === "submitted");
  const verified = db.payments.filter((x) => x.status === "verified");
  const links = [
    { href: "/admin/settlements/dues/", icon: ListChecks, en: "Partner dues board", hi: "पार्टनर बकाया बोर्ड", n: dues.filter((d) => d.total > 0).length },
    { href: "/admin/settlements/verify/", icon: ShieldCheck, en: "Payment verification", hi: "भुगतान सत्यापन", n: toVerify.length + verified.length },
    { href: "/admin/settlements/overdue/", icon: AlertTriangle, en: "Overdue management", hi: "बकाया प्रबंधन", n: dues.filter((d) => d.overdue.length).length },
    { href: "/admin/settlements/schedule/", icon: CalendarClock, en: "Reminder schedule", hi: "रिमाइंडर शेड्यूल" },
    { href: "/admin/settlements/reversals/", icon: Undo2, en: "Commission reversals", hi: "कमीशन रिवर्सल", n: db.adjustments.length },
    { href: "/admin/settlements/settings/", icon: Settings, en: "Settlement settings", hi: "सेटलमेंट सेटिंग" },
  ];
  return (
    <Staff p="settlements" what="settlements">
      <Screen title={L("Settlements", "सेटलमेंट")}>
        <Chips value={p} onChange={setP} options={[{ value: "4", label: L("4 weeks", "4 सप्ताह") }, { value: "13", label: L("3 months", "3 माह") }, { value: "52", label: L("1 year", "1 वर्ष") }]} />
        <div className="grid grid-cols-2 gap-2">
          <Stat icon={Wallet} label={L("Total collected", "कुल प्राप्त")} value={inrShort(sum("collected"))} />
          <Stat icon={Percent} tone="purple" label={L("Partner commission", "पार्टनर कमीशन")} value={inrShort(sum("commission"))} />
          <Stat icon={AlertTriangle} tone="orange" label={L("Outstanding dues", "बकाया")} value={inrShort(outstanding)} sub={`${inrShort(overdue)} ${L("overdue", "अतिदेय")}`} href="/admin/settlements/dues/" testId="settle-outstanding" />
          <Stat icon={CheckCircle2} tone="green" label={L("Settled", "सेटल")} value={inrShort(sum("settled"))} />
        </div>
        <Card>
          <div className="mb-1 text-sm font-semibold">{L("Weekly collected vs settled", "साप्ताहिक प्राप्त बनाम सेटल")}</div>
          <BarChart title="Weekly collected vs settled" labels={data.map((x) => x.k.slice(5))} format={rupeeAxis} series={[{ name: L("Collected", "प्राप्त"), values: data.map((x) => x.collected / 100) }, { name: L("Settled", "सेटल"), values: data.map((x) => x.settled / 100) }]} />
          <DataTable head={["Week", "Collected (₹)", "Commission (₹)", "Settled (₹)"]} rows={data.map((x) => [x.k, x.collected / 100, x.commission / 100, x.settled / 100])} />
        </Card>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {links.map((x) => <Link key={x.href} href={x.href} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-canvas"><x.icon className="size-4 text-blue" /><span className="flex-1">{L(x.en, x.hi)}</span>{x.n != null ? <span className="rounded-full bg-slate-100 px-2 text-xs font-bold">{x.n}</span> : null}<ChevronRight className="size-4 text-muted" /></Link>)}
        </div>
        <p className="text-center text-xs text-muted"><BellRing className="mr-1 inline size-3" />{L("Statements are generated every Monday for the previous Monday–Sunday week.", "हर सोमवार पिछले सोमवार–रविवार सप्ताह का स्टेटमेंट बनता है।")} {L("Grace period", "छूट अवधि")}: {db.settings.overdueGraceDays} {L("days", "दिन")}.</p>
      </Screen>
    </Staff>
  );
}
