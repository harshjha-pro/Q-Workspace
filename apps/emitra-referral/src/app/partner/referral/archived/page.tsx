"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Archive, Lock, Info } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Banner, Btn, Card, Field, Pill, Screen, TextArea, fmtDate, fmtDateTime, toast } from "@/components/ui";
import { docAccessOf } from "@/lib/store/selectors";

/** Screen 129 – Archived Document Access Request (partner side) */
export default function Archived() {
  const { db, r, L, act } = usePartnerReferral();
  const [reason, setReason] = useState("");
  if (!r) return <NotFound />;
  const access = docAccessOf(db, r);
  const docs = db.docs.filter((d) => d.referralId === r.id && d.status !== "replaced");
  const reqs = db.archiveRequests.filter((a) => a.referralId === r.id);
  const pending = reqs.find((a) => a.status === "pending");
  return (
    <Screen title={L("Archived documents", "संग्रहीत दस्तावेज़")} back>
      <Card className="flex items-center gap-2"><CheckCircle2 className="size-6 text-green" /><b className="text-lg">{r.id}</b><Pill tone="green">{L("Completed", "पूर्ण")}</Pill></Card>
      {docs.length ? docs.map((d) => (
        <Card key={d.id} className="flex items-center gap-3"><FileText className="size-6 text-blue" /><span className="flex-1 font-semibold">{d.reqName} – {L("archived", "संग्रहीत")}</span><Archive className="size-5 text-muted" /></Card>
      )) : <Card className="text-sm text-muted">{r.docsPurged ? L("Documents were deleted after the retention period.", "रिटेंशन अवधि के बाद दस्तावेज़ हटा दिए गए।") : "—"}</Card>}
      <Banner tone="blue" icon={Lock}><b>{L("This document is archived.", "यह दस्तावेज़ संग्रहीत है।")}</b> {L("Request admin approval to view it.", "देखने के लिए एडमिन से अनुमति माँगें।")} {access.archivesAt ? `(${L("archived on", "संग्रहीत")} ${fmtDate(access.archivesAt)})` : ""}</Banner>
      {pending ? (
        <Banner tone="orange" icon={Info}>{L("Admin approval required – your request is pending.", "एडमिन की अनुमति आवश्यक – आपका अनुरोध लंबित है।")}</Banner>
      ) : (
        <>
          <Field label={L("Reason for request", "अनुरोध का कारण")} required hint={`${reason.length}/200`}>
            <TextArea maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={L("Need to verify customer record", "ग्राहक रिकॉर्ड सत्यापित करना है")} />
          </Field>
          <Btn block disabled={reason.trim().length < 5} onClick={() => { act.requestArchiveAccess(r.id, reason.trim()); setReason(""); toast(L("Access request sent", "अनुरोध भेजा गया")); }}>{L("Send access request", "अनुरोध भेजें")}</Btn>
        </>
      )}
      {reqs.length ? (
        <Card>
          <div className="mb-1 text-sm font-semibold">{L("Your requests", "आपके अनुरोध")}</div>
          {reqs.map((a) => (
            <div key={a.id} className="border-t border-line py-2 text-sm first:border-0">
              <div className="flex justify-between"><span>{a.reason}</span><Pill tone={a.status === "approved" ? "green" : a.status === "rejected" ? "red" : "orange"}>{a.status}</Pill></div>
              <div className="text-xs text-muted">{fmtDateTime(a.at)}{a.note ? ` · ${a.note}` : ""}</div>
              {a.status === "approved" ? <div className="mt-1 text-xs text-success">{L("Admin will share the document copy with you on WhatsApp/email. Access is logged.", "एडमिन दस्तावेज़ की प्रति WhatsApp/ईमेल पर साझा करेंगे। पहुँच लॉग होती है।")}</div> : null}
            </div>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
