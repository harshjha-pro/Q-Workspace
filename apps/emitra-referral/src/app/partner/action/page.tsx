"use client";

import { useMemo } from "react";
import { AlertTriangle, FileWarning, IndianRupee, MessageSquare, Bell, ArrowRight } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Card, Empty, IconTile, Screen, SectionTitle, fmtDate, inr, ago } from "@/components/ui";
import { outstandingFor } from "@/lib/store/selectors";

/** Screen 11 – Needs Your Action */
export default function NeedsAction() {
  const { db, me, partner, refs, L, can } = usePartner();
  const docs = refs.filter((r) => r.status === "needs_action");
  const missing = docs.filter((r) => r.docRequests.some((q) => !q.resolvedAt && !db.docs.some((d) => d.referralId === r.id && d.reqId === q.reqId && d.status === "reupload")));
  const corrections = refs.filter((r) => db.docs.some((d) => d.referralId === r.id && d.status === "reupload"));
  const out = outstandingFor(db, partner.id);
  const reminders = useMemo(() => db.notifications.filter((n) => n.to.partnerId === partner.id && n.needsAction && !n.readBy.includes(me!.id) && n.kind !== "doc_request").slice(0, 5), [db.notifications, partner.id, me]);
  const nothing = !missing.length && !corrections.length && !out.unpaid.length && !reminders.length;
  return (
    <Screen title={L("Needs Your Action", "आपकी कार्रवाई ज़रूरी")} back="/partner/">
      {nothing ? <Empty icon={Bell} title={L("Nothing pending", "कुछ लंबित नहीं")} sub={L("You're all caught up.", "सब काम पूरा है।")} /> : null}
      {missing.length ? (
        <>
          <SectionTitle>{L("Missing documents", "अधूरे दस्तावेज़")}</SectionTitle>
          <Card className="border-red-200 bg-red-50">
            <div className="flex items-center gap-3">
              <IconTile icon={AlertTriangle} tone="red" size="sm" />
              <div className="flex-1"><div className="font-semibold">{missing.length} {L("Documents Missing", "दस्तावेज़ बाकी")}</div><div className="text-xs text-muted">{L("Upload now to avoid delays", "देरी से बचने के लिए अभी अपलोड करें")}</div></div>
            </div>
          </Card>
          {missing.map((r) => {
            const q = r.docRequests.find((x) => !x.resolvedAt)!;
            return (
              <Card key={r.id}>
                <div className="flex justify-between text-sm"><b>{r.id}</b><span className={q.deadline < Date.now() ? "text-danger" : "text-muted"}>{L("Due", "अंतिम तिथि")} {fmtDate(q.deadline)}</span></div>
                <div className="text-sm">{r.customer.name} · {q.name}</div>
                <div className="mt-1 text-xs text-muted">{q.reason}</div>
                {can("upload_documents") ? <Btn className="mt-3" block variant="dark" href={`/partner/referral/request/?id=${r.id}`}>{L("Upload", "अपलोड करें")} <ArrowRight className="size-4" /></Btn> : null}
              </Card>
            );
          })}
        </>
      ) : null}
      {corrections.length ? (
        <>
          <SectionTitle>{L("Correction requests", "सुधार अनुरोध")}</SectionTitle>
          {corrections.map((r) => {
            const d = db.docs.find((x) => x.referralId === r.id && x.status === "reupload")!;
            return (
              <Card key={r.id} className="flex items-center gap-3">
                <IconTile icon={FileWarning} tone="orange" size="sm" />
                <div className="flex-1 text-sm"><b>{r.id}</b> · {d.reqName}<div className="text-xs text-muted">{d.reason}</div></div>
                <Btn variant="outline" className="min-h-10" href={`/partner/referral/correction/?id=${r.id}&doc=${d.id}`}>{L("Fix", "ठीक करें")}</Btn>
              </Card>
            );
          })}
        </>
      ) : null}
      {out.unpaid.length && can("view_earnings") ? (
        <>
          <SectionTitle>{L("Pending payments", "लंबित भुगतान")}</SectionTitle>
          <Card className="border-amber-200 bg-amber-50">
            <div className="flex items-center gap-3">
              <IconTile icon={IndianRupee} tone="orange" size="sm" />
              <div className="flex-1"><div className="font-semibold">{out.unpaid.length} {L("Payment Pending", "भुगतान लंबित")}</div><div className="text-lg font-bold">{inr(out.unpaidTotal)}</div>
                {out.overdue.length ? <div className="text-xs font-semibold text-danger">{L("Overdue by", "बकाया")} {out.maxDaysOverdue} {L("days", "दिन")}</div> : null}</div>
            </div>
            <Btn className="mt-3" block variant="dark" href={out.overdue.length ? "/partner/money/overdue/" : `/partner/money/pay/?week=${out.unpaid[0].weekKey}`}>{L("Pay now", "अभी भुगतान करें")}</Btn>
          </Card>
        </>
      ) : null}
      {reminders.length ? (
        <>
          <SectionTitle>{L("Reminders", "रिमाइंडर")}</SectionTitle>
          <div className="card divide-y divide-line p-0">
            {reminders.map((n) => (
              <a key={n.id} href={n.url} className="flex items-start gap-3 px-4 py-3">
                <MessageSquare className="mt-0.5 size-4 text-blue" />
                <div className="flex-1 text-sm"><div className="font-medium">{n.title}</div><div className="text-xs text-muted">{n.body} · {ago(n.at)}</div></div>
              </a>
            ))}
          </div>
        </>
      ) : null}
    </Screen>
  );
}
