"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText, Clock } from "lucide-react";
import { useAdmin, useDues, Staff } from "@/components/admin";
import { Btn, Card, Chips, Field, Input, Screen, Select, downloadFile, fmtDateTime, printHtml, toCsv, toast } from "@/components/ui";
import { DAY, referralTotalsOf, STATUS_LABEL } from "@/lib/store/selectors";

type Kind = "referrals" | "commission" | "settlements" | "dues" | "partners" | "audit";

/** Screen 111 – Reports & Exports (CSV/PDF, date range, generated timestamp) */
export default function Reports() {
  const { db, L, partnerOf, userName, me } = useAdmin();
  const dues = useDues();
  const [kind, setKind] = useState<Kind>("referrals");
  const [range, setRange] = useState<"7" | "30" | "90" | "custom">("30");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [log, setLog] = useState<{ at: number; name: string; fmt: string }[]>([]);
  const span = range === "custom" ? { a: from ? new Date(`${from}T00:00:00+05:30`).getTime() : 0, b: to ? new Date(`${to}T23:59:59+05:30`).getTime() : Date.now() } : { a: Date.now() - Number(range) * DAY, b: Date.now() };
  const inR = (t: number) => t >= span.a && t <= span.b;
  const build = (): { title: string; rows: (string | number)[][] } => {
    switch (kind) {
      case "referrals": return { title: "Referrals", rows: [["Referral ID", "Submitted", "Partner", "Customer", "Mobile", "Vehicle", "Services", "Status", "Service fee", "Govt fee", "Locked rate", "Commission", "Collected", "Assigned to", "Completed"], ...db.referrals.filter((r) => inR(r.submittedAt)).map((r) => { const t = referralTotalsOf(r); return [r.id, new Date(r.submittedAt).toISOString(), partnerOf(r.partnerId)?.centreName ?? "", r.customer.name, r.customer.mobile, r.vehicleNo, r.lines.map((l) => l.serviceName).join("; "), STATUS_LABEL[r.status], t.serviceFee / 100, t.govtFee / 100, r.lines.map((l) => `${l.lockedRate}%`).join("; "), t.commission / 100, r.amountCollected / 100, userName(r.assignedTo), r.completedAt ? new Date(r.completedAt).toISOString() : ""]; })] };
      case "commission": return { title: "Commission", rows: [["Referral ID", "Partner", "Service", "Service fee", "Rate", "Source", "Commission", "Completed"], ...db.referrals.filter((r) => r.completedAt && inR(r.completedAt)).flatMap((r) => r.lines.map((l) => [r.id, partnerOf(r.partnerId)?.centreName ?? "", l.serviceName, l.serviceFee / 100, l.lockedRate, l.rateSource, r.status === "cancelled" ? 0 : l.commission / 100, new Date(r.completedAt!).toISOString()]))] };
      case "settlements": return { title: "Settlements", rows: [["Partner", "Week", "Collected", "Commission", "Reversals", "Brought forward", "Net", "Status", "Due"], ...dues.flatMap((d) => d.statements.filter((s) => inR(s.generatedAt.getTime())).map((s) => [d.p.centreName, s.weekKey, s.collected / 100, s.commission / 100, s.reversals / 100, s.broughtForward / 100, s.net / 100, s.status, s.dueAt.toISOString().slice(0, 10)]))] };
      case "dues": return { title: "Outstanding dues", rows: [["Partner", "Code", "Outstanding", "Overdue", "Max days overdue", "Open statements"], ...dues.filter((d) => d.total > 0).map((d) => [d.p.centreName, d.p.code, d.total / 100, d.overdueTotal / 100, d.maxDaysOverdue, d.open.length])] };
      case "partners": return { title: "Partners", rows: [["Code", "Centre", "Owner", "Mobile", "City", "Status", "Referrals in range", "Since"], ...db.partners.map((p) => [p.code, p.centreName, p.ownerName, p.ownerMobile, p.city, p.status, db.referrals.filter((r) => r.partnerId === p.id && inR(r.submittedAt)).length, new Date(p.createdAt).toISOString().slice(0, 10)])] };
      case "audit": return { title: "Audit log", rows: [["Time", "Actor", "Action", "Entity", "Detail", "Reason"], ...db.audit.filter((a) => inR(a.at)).map((a) => [new Date(a.at).toISOString(), userName(a.actor), a.action, a.entity, a.detail, a.reason ?? ""])] };
    }
  };
  const run = (fmt: "csv" | "pdf") => {
    const { title, rows } = build();
    const at = Date.now();
    const stamp = `Generated ${fmtDateTime(at)} by ${me.name}`;
    const name = `${title.toLowerCase().replace(/\s/g, "-")}-${new Date(at).toISOString().slice(0, 10)}`;
    if (fmt === "csv") downloadFile(`${name}.csv`, toCsv([...rows, [], [stamp]]));
    else printHtml(title, `<h1>${title}</h1><p>${stamp}</p><table>${rows.slice(0, 500).map((r, i) => `<tr>${r.map((c) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join("")}</tr>`).join("")}</table>`);
    setLog([{ at, name: `${title} (${rows.length - 1} rows)`, fmt: fmt.toUpperCase() }, ...log]);
    toast(`${title} ${L("report generated", "रिपोर्ट बनी")}`);
  };
  return (
    <Staff p="analytics" what="reports">
      <Screen title={L("Reports & Exports", "रिपोर्ट और निर्यात")} back="/admin/more/">
        <Field label={L("Report", "रिपोर्ट")}><Select value={kind} onChange={(e) => setKind(e.target.value as Kind)} options={[{ value: "referrals", label: L("Referrals", "रेफ़रल") }, { value: "commission", label: L("Commission (completed)", "कमीशन (पूर्ण)") }, { value: "settlements", label: L("Weekly settlements", "साप्ताहिक सेटलमेंट") }, { value: "dues", label: L("Outstanding dues", "बकाया") }, { value: "partners", label: L("Partners", "पार्टनर") }, { value: "audit", label: L("Audit log", "ऑडिट लॉग") }]} data-testid="report-kind" /></Field>
        <Card className="space-y-2">
          <div className="text-sm font-semibold">{L("Date range", "तिथि सीमा")}</div>
          <Chips value={range} onChange={setRange} options={[{ value: "7", label: "7d" }, { value: "30", label: "30d" }, { value: "90", label: "90d" }, { value: "custom", label: L("Custom", "कस्टम") }]} />
          {range === "custom" ? <div className="grid grid-cols-2 gap-2"><Input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} /><Input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} /></div> : null}
          <div className="text-xs text-muted">{build().rows.length - 1} {L("rows", "पंक्तियाँ")}</div>
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <Btn icon={FileSpreadsheet} onClick={() => run("csv")} data-testid="export-csv">CSV</Btn>
          <Btn variant="outline" icon={FileText} onClick={() => run("pdf")}>PDF</Btn>
        </div>
        {log.length ? <Card><div className="mb-1 text-sm font-semibold"><Clock className="mr-1 inline size-4" />{L("Generated this session", "इस सत्र में बनी")}</div>{log.map((l) => <div key={l.at} className="py-1 text-xs"><b>{l.fmt}</b> · {l.name} · {fmtDateTime(l.at)}</div>)}</Card> : null}
        <p className="text-center text-xs text-muted">{L("Financial history is permanent and always exportable, even after documents are archived.", "वित्तीय इतिहास स्थायी है और हमेशा निर्यात योग्य है।")}</p>
      </Screen>
    </Staff>
  );
}
