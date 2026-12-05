"use client";

import { FileQuestion, Upload, CheckCircle2 } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Btn, Card, Empty, Pill, Screen, fmtDate, ago } from "@/components/ui";

/** Screen 29 – Document Request */
export default function DocRequest() {
  const { db, r, L, can } = usePartnerReferral();
  if (!r) return <NotFound />;
  const open = r.docRequests.filter((q) => !q.resolvedAt);
  const closed = r.docRequests.filter((q) => q.resolvedAt);
  const who = (id: string) => db.users.find((u) => u.id === id)?.name ?? "Admin";
  return (
    <Screen title={L("Document Request", "दस्तावेज़ अनुरोध")} back sub={`${r.id} · ${r.customer.name}`}>
      {!open.length ? <Empty icon={CheckCircle2} title={L("No pending requests", "कोई लंबित अनुरोध नहीं")} /> : null}
      {open.map((q) => {
        const overdue = q.deadline < Date.now();
        return (
          <Card key={q.id} className="space-y-2">
            <div className="flex items-start gap-3">
              <FileQuestion className="mt-0.5 size-6 text-warning" />
              <div className="flex-1">
                <div className="font-semibold">{q.name}</div>
                <div className="text-sm">{q.reason}</div>
                <div className="mt-1 text-xs text-muted">{L("Requested by", "अनुरोधकर्ता")} {who(q.by)} · {ago(q.createdAt)}</div>
              </div>
              <Pill tone={overdue ? "red" : "orange"}>{L("Due", "अंतिम")} {fmtDate(q.deadline)}</Pill>
            </div>
            {can("upload_documents") ? <Btn block icon={Upload} href={`/partner/referral/upload/?id=${r.id}&req=${q.reqId ?? ""}&name=${encodeURIComponent(q.name)}`}>{L("Upload document", "दस्तावेज़ अपलोड करें")}</Btn> : null}
          </Card>
        );
      })}
      {closed.length ? (
        <Card>
          <div className="mb-1 text-sm font-semibold text-muted">{L("Completed requests", "पूरे अनुरोध")}</div>
          {closed.map((q) => <div key={q.id} className="flex items-center gap-2 border-t border-line py-2 text-sm first:border-0"><CheckCircle2 className="size-4 text-green" />{q.name}<span className="ml-auto text-xs text-muted">{fmtDate(q.resolvedAt!)}</span></div>)}
        </Card>
      ) : null}
    </Screen>
  );
}
