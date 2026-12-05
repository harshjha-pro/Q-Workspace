"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Archive, Lock, Info, Eye, Unlock } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Banner, Btn, Card, Field, Modal, Pill, Screen, TextArea, fmtDate, fmtDateTime, toast } from "@/components/ui";
import { DocPages } from "@/components/docs";
import type { Doc } from "@/lib/store/types";
import { docAccessOf } from "@/lib/store/selectors";

/** Screen 129 – Archived Document Access Request (partner side) */
export default function Archived() {
  const { db, r, L, act } = usePartnerReferral();
  const [reason, setReason] = useState("");
  const [view, setView] = useState<Doc | null>(null);
  if (!r) return <NotFound />;
  const access = docAccessOf(db, r);
  const docs = db.docs.filter((d) => d.referralId === r.id && d.status !== "replaced");
  const reqs = db.archiveRequests.filter((a) => a.referralId === r.id);
  const pending = reqs.find((a) => a.status === "pending");
  // An approved request grants 7 days of logged, view-only access.
  const grant = reqs.find((a) => a.status === "approved" && a.decidedAt && Date.now() - a.decidedAt < 7 * 86400e3);
  const open = (d: Doc) => { act.logDocAccess(d.id, "doc.view", `Approved archive access (${grant!.id})`); setView(d); };
  return (
    <Screen title={L("Archived documents", "संग्रहीत दस्तावेज़")} back>
      <Card className="flex items-center gap-2"><CheckCircle2 className="size-6 text-green" /><b className="text-lg">{r.id}</b><Pill tone="green">{L("Completed", "पूर्ण")}</Pill></Card>
      {docs.length ? docs.map((d) => (
        <Card key={d.id} className="flex items-center gap-3"><FileText className="size-6 text-blue" /><span className="flex-1 font-semibold">{d.reqName} – {L("archived", "संग्रहीत")}</span>{grant ? <button aria-label={`View ${d.reqName}`} onClick={() => open(d)} className="rounded-full p-2 text-blue" data-testid="archived-view"><Eye className="size-5" /></button> : <Archive className="size-5 text-muted" />}</Card>
      )) : <Card className="text-sm text-muted">{r.docsPurged ? L("Documents were deleted after the retention period.", "रिटेंशन अवधि के बाद दस्तावेज़ हटा दिए गए।") : "—"}</Card>}
      {grant ? <Banner tone="green" icon={Unlock}>{L("Access approved until", "पहुँच स्वीकृत")} {fmtDate(grant.decidedAt! + 7 * 86400e3)}. {L("Views are logged.", "देखना लॉग होता है।")}</Banner> : null}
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
              {a.status === "approved" ? <div className="mt-1 text-xs text-success">{L("View-only access for 7 days from approval. Every view is logged.", "स्वीकृति से 7 दिन तक केवल देखने की पहुँच। हर बार देखना लॉग होता है।")}</div> : null}
            </div>
          ))}
        </Card>
      ) : null}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.reqName ?? ""}>
        {view ? <><DocPages id={view.id} hasBlob={view.hasBlob} pages={view.pages} name={view.reqName} /><p className="mt-2 text-center text-xs text-muted">{L("This view is logged.", "यह देखना लॉग किया गया है।")}</p></> : null}
      </Modal>
    </Screen>
  );
}
