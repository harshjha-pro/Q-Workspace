"use client";

import { AlertTriangle, Phone, CheckCircle2, BellRing } from "lucide-react";
import { usePartnerMoney } from "@/components/money";
import { Perm } from "@/components/partner";
import { Banner, Btn, Card, Screen, fmtDate, fmtDateTime, inr, weekRange } from "@/components/ui";
import { addDays } from "@/lib/week";

/** Screen 42 – Overdue Statement */
function Inner() {
  const { db, out, partner, L } = usePartnerMoney();
  const st = db.settings;
  const s = out.overdue[0] ?? out.unpaid[0];
  if (!s) return <Screen title={L("Overdue Statement", "बकाया स्टेटमेंट")} back><Banner tone="green" icon={CheckCircle2}>{L("Nothing overdue. Thank you!", "कुछ बकाया नहीं। धन्यवाद!")}</Banner></Screen>;
  const sent = Object.entries(db.statementMeta).filter(([k]) => k.startsWith(partner.id + "|")).flatMap(([, m]) => m.reminders).sort((a, b) => b.at - a.at);
  const schedule = [
    st.reminders.dayBefore.on && { when: addDays(s.dueAt, -1), label: `${L("1 day before due date", "देय तिथि से 1 दिन पहले")} (${st.reminders.dayBefore.channel})` },
    st.reminders.dueDay.on && { when: s.dueAt, label: `${L("On due date", "देय तिथि पर")} (${st.reminders.dueDay.channel})` },
    st.reminders.afterDue.on && { when: addDays(s.dueAt, st.reminders.afterDue.days), label: `${st.reminders.afterDue.days} ${L("days after due", "दिन बाद")} (${st.reminders.afterDue.channel})` },
  ].filter(Boolean) as { when: Date; label: string }[];
  return (
    <Screen title={L("Overdue Statement", "बकाया स्टेटमेंट")} back="/partner/money/">
      <Card className="border-amber-200 bg-amber-50">
        <div className="flex items-start gap-3">
          <AlertTriangle className="size-8 shrink-0 text-warning" />
          <div><div className="text-2xl font-bold">{inr(out.overdue.length ? out.overdueTotal : out.unpaidTotal)}</div><div className="text-sm">{out.overdue.length ? L("is overdue", "बकाया है") : L("is due", "देय है")}</div>
            <div className="mt-1 text-xs text-muted">{L(`Grace period of ${st.overdueGraceDays} days`, `${st.overdueGraceDays} दिन की छूट अवधि`)} {out.overdue.length ? L("is over.", "समाप्त हो गई।") : ""}</div></div>
        </div>
      </Card>
      <Card>
        <div className="text-sm text-muted">{L("Outstanding Amount", "बकाया राशि")}</div>
        <div className="text-3xl font-bold" data-testid="overdue-amount">{inr(out.unpaidTotal)}</div>
        <div className="mt-3 text-sm text-muted">{L("Due Date", "देय तिथि")}</div>
        <div className="text-lg font-bold">{fmtDate(s.dueAt)}</div>
        <div className="text-xs text-muted">{L("Statement", "स्टेटमेंट")}: {weekRange(s.weekStart, s.weekEnd)}{out.unpaid.length > 1 ? ` + ${out.unpaid.length - 1} ${L("more", "और")}` : ""}</div>
      </Card>
      <Btn variant="dark" block href={`/partner/money/pay/?week=${s.weekKey}`}>{L("Pay Now", "अभी भुगतान करें")}</Btn>
      <Card>
        <div className="mb-2 flex items-center gap-2 font-semibold"><BellRing className="size-4" />{L("Reminder schedule", "रिमाइंडर शेड्यूल")}</div>
        {schedule.map((x) => <div key={x.label} className={`flex justify-between py-1 text-sm ${x.when.getTime() < Date.now() ? "text-muted line-through" : ""}`}><span>{x.label}</span><span>{fmtDate(x.when)}</span></div>)}
        {sent.length ? <div className="mt-2 border-t border-line pt-2 text-xs text-muted">{L("Last reminder", "अंतिम रिमाइंडर")}: {fmtDateTime(sent[0].at)} ({sent[0].channel})</div> : null}
        {(st.pauseReferralsWhenOverdue || partner.pauseWhenOverdue) ? <div className="mt-2 text-xs font-semibold text-danger">{L("New referrals are paused until dues are cleared.", "बकाया चुकाने तक नए रेफ़रल रुके हैं।")}</div> : null}
      </Card>
      <Card className="flex items-center gap-3">
        <Phone className="size-5 text-blue" />
        <div className="flex-1 text-sm"><b>{L("Need Help?", "मदद चाहिए?")}</b><div className="text-xs text-muted">{L("Contact Support", "सहायता से संपर्क करें")}</div></div>
        <Btn variant="outline" className="min-h-10" href={`tel:${st.supportPhone}`}>{L("Call", "कॉल")}</Btn>
      </Card>
    </Screen>
  );
}

export default function Overdue() {
  return <Perm p="view_earnings" what="view settlements"><Inner /></Perm>;
}
