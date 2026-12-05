"use client";

import Link from "next/link";
import { useState } from "react";
import { BellRing, AlertTriangle, Phone } from "lucide-react";
import { useAdmin, useDues, Staff } from "@/components/admin";
import { Banner, Btn, Empty, Screen, ago, inr } from "@/components/ui";

/** Screen 97 – Overdue Management (grace period, outstanding, reminders) */
export default function Overdue() {
  const { db, L } = useAdmin();
  const dues = useDues();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const rows = dues.filter((d) => d.overdue.length).sort((a, b) => b.maxDaysOverdue - a.maxDaysOverdue);
  const inGrace = dues.filter((d) => d.unpaid.length && !d.overdue.length);
  const lastReminder = (pid: string) => Object.entries(db.statementMeta).filter(([k]) => k.startsWith(`${pid}|`)).flatMap(([, m]) => m.reminders).sort((a, b) => b.at - a.at)[0];
  return (
    <Staff p="settlements" what="overdue management">
      <Screen title={L("Overdue Management", "बकाया प्रबंधन")} back="/admin/settlements/"
        footer={rows.length ? <Btn block icon={BellRing} disabled={!sel.size} href={`/admin/settlements/remind/?p=${[...sel].join(",")}`} data-testid="overdue-remind">{L("Send reminder", "रिमाइंडर भेजें")} ({sel.size})</Btn> : undefined}>
        <Banner tone="blue">{L("Grace period", "छूट अवधि")}: <b>{db.settings.overdueGraceDays} {L("days", "दिन")}</b> {L("after Monday statement.", "सोमवार स्टेटमेंट के बाद।")} {inGrace.length} {L("partner(s) currently within grace.", "पार्टनर अभी छूट अवधि में।")} <Link href="/admin/settlements/schedule/" className="font-semibold underline">{L("Reminder schedule", "रिमाइंडर शेड्यूल")}</Link></Banner>
        {rows.length ? (
          <>
            <button className="text-sm font-semibold text-blue" onClick={() => setSel(sel.size === rows.length ? new Set() : new Set(rows.map((r) => r.p.id)))}>{sel.size === rows.length ? L("Clear selection", "चयन हटाएँ") : L("Select all", "सभी चुनें")} ({rows.length})</button>
            <div className="card divide-y divide-line overflow-hidden p-0">
              {rows.map((r) => {
                const last = lastReminder(r.p.id);
                return (
                  <label key={r.p.id} className={`flex cursor-pointer items-center gap-3 px-4 py-3 ${sel.has(r.p.id) ? "bg-sky" : ""}`}>
                    <input type="checkbox" className="size-5 accent-[#0b2a5b]" checked={sel.has(r.p.id)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(r.p.id); else n.delete(r.p.id); setSel(n); }} aria-label={`Select ${r.p.centreName}`} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/settlements/statement/?p=${r.p.id}&week=${r.overdue[0].weekKey}`} className="block truncate text-sm font-semibold">{r.p.centreName}</Link>
                      <div className="text-xs text-muted"><AlertTriangle className="mr-1 inline size-3 text-danger" />{r.maxDaysOverdue} {L("days overdue", "दिन बकाया")} · {r.overdue.length} {L("statement(s)", "स्टेटमेंट")}</div>
                      <div className="text-[11px] text-muted">{last ? `${L("Last reminder", "अंतिम रिमाइंडर")} ${ago(last.at)} (${last.channel})` : L("No reminder sent", "कोई रिमाइंडर नहीं")}{r.maxDaysOverdue >= db.settings.reminders.escalateAfterDays ? ` · ${L("escalate", "एस्केलेट करें")}` : ""}</div>
                    </div>
                    <div className="text-right"><div className="font-bold text-danger">{inr(r.overdueTotal)}</div><a href={`tel:${r.p.ownerMobile}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-xs text-blue"><Phone className="size-3" />{L("Call", "कॉल")}</a></div>
                  </label>
                );
              })}
            </div>
          </>
        ) : <Empty icon={AlertTriangle} title={L("No overdue partners", "कोई बकाया पार्टनर नहीं")} />}
      </Screen>
    </Staff>
  );
}
