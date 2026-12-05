"use client";

import { useState } from "react";
import { AlertCircle, RefreshCw, History } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Banner, Btn, Card, Modal, Pill, Screen, fmtDateTime, fmtSize, useParam } from "@/components/ui";
import { DocPages, DocThumb } from "@/components/docs";
import type { Doc } from "@/lib/store/types";

/** Screen 30 – Document Correction */
export default function Correction() {
  const { db, r, L, act } = usePartnerReferral();
  const docId = useParam("doc");
  const [view, setView] = useState<Doc | null>(null);
  if (!r) return <NotFound />;
  const doc = db.docs.find((d) => d.id === docId && d.referralId === r.id) ?? db.docs.find((d) => d.referralId === r.id && d.status === "reupload");
  if (!doc) return <Screen title={L("Document Correction", "दस्तावेज़ सुधार")} back><Banner tone="green">{L("No corrections needed.", "कोई सुधार आवश्यक नहीं।")}</Banner></Screen>;
  const history = db.docs.filter((d) => d.referralId === r.id && d.reqName === doc.reqName).sort((a, b) => b.uploadedAt - a.uploadedAt);
  const current = history[0];
  return (
    <Screen title={L("Document Correction", "दस्तावेज़ सुधार")} back sub={`${r.id} · ${doc.reqName}`}>
      {current.status === "reupload" ? (
        <Banner tone="red" icon={AlertCircle}><b>{L("Rejection reason", "अस्वीकृति का कारण")}:</b> {current.reason}</Banner>
      ) : <Banner tone="green">{L("Replacement uploaded. Waiting for admin review.", "नया दस्तावेज़ अपलोड हुआ। एडमिन समीक्षा का इंतज़ार।")}</Banner>}
      <Card className="flex items-center gap-3">
        <DocThumb id={current.id} hasBlob={current.hasBlob} name={current.fileName} />
        <div className="flex-1 text-sm"><div className="font-semibold">{current.fileName}</div><div className="text-xs text-muted">{fmtSize(current.size)} · {fmtDateTime(current.uploadedAt)}</div></div>
        <Btn variant="ghost" className="min-h-9" onClick={() => { act.logDocAccess(current.id, "doc.view"); setView(current); }}>{L("View", "देखें")}</Btn>
      </Card>
      {current.status === "reupload" ? <Btn block icon={RefreshCw} href={`/partner/referral/upload/?id=${r.id}&req=${current.reqId}&name=${encodeURIComponent(current.reqName)}&replace=${current.id}`}>{L("Replace document", "दस्तावेज़ बदलें")}</Btn> : null}
      <Card>
        <div className="mb-2 flex items-center gap-2 font-semibold"><History className="size-4" />{L("Previous versions", "पिछले संस्करण")}</div>
        {history.map((d, i) => (
          <button key={d.id} onClick={() => { act.logDocAccess(d.id, "doc.view"); setView(d); }} className="flex w-full items-center gap-3 border-t border-line py-2 text-left text-sm first:border-0">
            <span className="w-6 text-xs text-muted">v{history.length - i}</span>
            <span className="flex-1 truncate">{d.fileName}<span className="block text-xs text-muted">{fmtDateTime(d.uploadedAt)}</span></span>
            <Pill tone={d.status === "approved" ? "green" : d.status === "reupload" ? "red" : d.status === "replaced" ? "gray" : "blue"}>{d.status === "reupload" ? L("Rejected", "अस्वीकृत") : d.status === "replaced" ? L("Replaced", "बदला गया") : d.status === "approved" ? L("Approved", "स्वीकृत") : L("In review", "समीक्षा में")}</Pill>
          </button>
        ))}
      </Card>
      <Modal open={!!view} onClose={() => setView(null)} title={view?.fileName ?? ""}>{view ? <DocPages id={view.id} hasBlob={view.hasBlob} pages={view.pages} name={view.reqName} /> : null}</Modal>
    </Screen>
  );
}
