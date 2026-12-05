"use client";

import { Suspense, useState } from "react";
import { ShieldAlert, Download, Eye, Lock } from "lucide-react";
import { useAdminReferral, Staff, RefNotFound } from "@/components/admin";
import { DocPages } from "@/components/docs";
import { Banner, Btn, Card, Field, KV, Modal, Screen, Select, TextArea, fmtDate, fmtDateTime, toast } from "@/components/ui";
import { docAccessOf, docsOf } from "@/lib/store/selectors";
import { loadBlob } from "@/lib/store";
import type { Doc } from "@/lib/store/types";

/** Screen 118 – Archived Document Viewer (admin-only, reason before opening, access logging) */
function Inner() {
  const { db, r, me, act, L, partnerOf } = useAdminReferral();
  const [preset, setPreset] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState<string | null>(null);
  const [view, setView] = useState<Doc | null>(null);
  if (!r) return <RefNotFound />;
  if (me.role !== "admin_owner" && me.role !== "admin_staff") return null;
  const access = docAccessOf(db, r);
  const docs = docsOf(db, r.id).filter((d) => d.status !== "replaced");
  const why = [preset, note.trim()].filter(Boolean).join(" – ");
  const open = (d: Doc) => { act.logDocAccess(d.id, "doc.view", reason!); setView(d); };
  const download = async (d: Doc) => {
    act.logDocAccess(d.id, "doc.download", reason!);
    const b = await loadBlob(`${d.id}#0`);
    if (!b) return toast(L("Sample document – no file stored", "नमूना दस्तावेज़ – फ़ाइल नहीं"), "error");
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = d.fileName; a.click();
  };
  return (
    <Screen title={L("Archived Documents", "संग्रहीत दस्तावेज़")} back="/admin/archive/" sub={`${r.id} · ${r.customer.name}`}>
      <Card>
        <KV k={L("Partner", "पार्टनर")} v={partnerOf(r.partnerId)?.centreName} />
        <KV k={L("Completed", "पूर्ण")} v={r.completedAt ? fmtDate(r.completedAt) : "—"} />
        <KV k={L("Archived on", "संग्रहीत")} v={access.archivesAt ? fmtDate(access.archivesAt) : "—"} />
        <KV k={L("Documents", "दस्तावेज़")} v={r.docsPurged ? L("Deleted under retention policy", "अवधि नीति अनुसार हटाए गए") : docs.length} />
      </Card>
      {r.docsPurged ? <Banner tone="gray">{L("Documents were deleted. The financial record of this referral is kept permanently.", "दस्तावेज़ हटा दिए गए हैं। इस रेफ़रल का वित्तीय रिकॉर्ड स्थायी रहता है।")}</Banner> : !reason ? (
        <Card className="space-y-3 border-amber-200 bg-amber-50">
          <div className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-5 text-warning" />{L("Reason required", "कारण आवश्यक")}</div>
          <p className="text-sm text-muted">{L("Archived documents are admin-only. Every view and download is logged with your reason.", "संग्रहीत दस्तावेज़ केवल एडमिन के लिए हैं। हर बार देखना और डाउनलोड आपके कारण सहित लॉग होता है।")}</p>
          <Field label={L("Reason", "कारण")} required><Select value={preset} onChange={(e) => setPreset(e.target.value)} options={[{ value: "", label: L("Select…", "चुनें…") }, { value: "Customer request", label: "Customer request" }, { value: "Partner access request", label: "Partner access request" }, { value: "Legal / compliance", label: "Legal / compliance" }, { value: "Audit", label: "Audit" }, { value: "Dispute resolution", label: "Dispute resolution" }]} data-testid="archive-reason" /></Field>
          <Field label={L("Details", "विवरण")}><TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <Btn block disabled={!preset} icon={Lock} onClick={() => setReason(why)} data-testid="archive-unlock">{L("Open documents", "दस्तावेज़ खोलें")}</Btn>
        </Card>
      ) : (
        <>
          <Banner tone="orange" icon={Lock}>{L("Access reason", "पहुँच कारण")}: {reason}</Banner>
          <div className="card divide-y divide-line overflow-hidden p-0">
            {docs.map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{d.reqName}</div><div className="text-xs text-muted">{d.fileName} · {fmtDateTime(d.uploadedAt)}</div></div>
                <button aria-label={`View ${d.reqName}`} onClick={() => open(d)} className="rounded-full p-2 text-blue" data-testid="archive-view-doc"><Eye className="size-4" /></button>
                <button aria-label={`Download ${d.reqName}`} onClick={() => download(d)} className="rounded-full p-2 text-blue"><Download className="size-4" /></button>
              </div>
            ))}
          </div>
        </>
      )}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.reqName ?? ""}>
        {view ? <><DocPages id={view.id} hasBlob={view.hasBlob} pages={view.pages} name={view.reqName} /><p className="mt-2 text-center text-xs text-muted">{L("Logged with reason", "कारण सहित लॉग")}: {reason}</p></> : null}
      </Modal>
    </Screen>
  );
}

export default function ArchiveViewer() {
  return <Staff p="documents" what="archived documents"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
