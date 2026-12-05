"use client";

import { useRouter } from "next/navigation";
import { XCircle, ListChecks, Plus, MessageSquare } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Btn, Card, Screen, fmtDateTime } from "@/components/ui";

/** Screen 32 – Rejected Referral */
export default function Rejected() {
  const { r, L, act, partner, can } = usePartnerReferral();
  const router = useRouter();
  if (!r) return <NotFound />;
  const ev = r.stageHistory.find((h) => h.status === "rejected");
  const recreate = () => {
    const id = act.createDraft(partner.id);
    act.updateDraft(id, (d) => {
      d.serviceIds = r.lines.map((l) => l.serviceId);
      d.customer = { ...r.customer };
      d.vehicleNo = r.vehicleNo;
      d.info = JSON.parse(JSON.stringify(r.info));
      d.duplicateAcknowledged = r.id;
    });
    router.push(`/partner/new/customer/?d=${id}`);
  };
  return (
    <Screen title={L("Rejected Referral", "अस्वीकृत रेफ़रल")} back>
      <div className="flex flex-col items-center py-4 text-center">
        <XCircle className="size-16 text-danger" />
        <div className="mt-2 text-xl font-bold">{r.id}</div>
        <div className="text-sm text-muted">{r.customer.name} · {r.lines.map((l) => l.serviceName).join(", ")}</div>
      </div>
      <Card className="border-red-200 bg-red-50">
        <div className="text-xs font-semibold uppercase text-danger">{L("Rejection reason", "अस्वीकृति का कारण")}</div>
        <div className="mt-1 text-[15px]">{r.rejectionReason ?? "—"}</div>
        {ev ? <div className="mt-1 text-xs text-muted">{fmtDateTime(ev.at)}</div> : null}
      </Card>
      <Card>
        <div className="mb-2 flex items-center gap-2 font-semibold"><ListChecks className="size-4" />{L("Next steps", "अगले कदम")}</div>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>{L("Explain the reason to the customer.", "ग्राहक को कारण बताएँ।")}</li>
          <li>{L("Fix the issue (documents, challan, details).", "समस्या ठीक करें (दस्तावेज़, चालान, विवरण)।")}</li>
          <li>{L("Create a new referral with corrected details.", "सही विवरण के साथ नया रेफ़रल बनाएँ।")}</li>
          <li>{L("No commission is charged for rejected referrals.", "अस्वीकृत रेफ़रल पर कोई कमीशन नहीं लगता।")}</li>
        </ol>
      </Card>
      {can("create_referral") ? <Btn block icon={Plus} onClick={recreate}>{L("Create new referral", "नया रेफ़रल बनाएँ")}</Btn> : null}
      <Btn block variant="outline" icon={MessageSquare} href={`/partner/referral/messages/?id=${r.id}`}>{L("Ask admin", "एडमिन से पूछें")}</Btn>
    </Screen>
  );
}
