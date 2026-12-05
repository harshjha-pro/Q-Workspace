"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ZoomIn, ZoomOut, RotateCw, CheckCircle2, RefreshCw, Download, ChevronLeft, ChevronRight, History } from "lucide-react";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { DocPages } from "@/components/docs";
import { Banner, Btn, Field, Modal, Pill, Screen, TextArea, fmtDateTime, fmtSize, toast, useParam } from "@/components/ui";
import { loadBlob } from "@/lib/store";
import { docAccessOf } from "@/lib/store/selectors";

/** Screen 64 – Document Review (full-screen preview, zoom, rotate, approve / re-upload) */
function Inner() {
  const { db, r, act, L, userName } = useAdminReferral();
  const docId = useParam("doc");
  const router = useRouter();
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [ask, setAsk] = useState(false);
  const [reason, setReason] = useState("");
  const logged = useRef<string | null>(null);
  const archived = r ? docAccessOf(db, r).access === "archived" : false;
  const docs = r && !archived ? db.docs.filter((d) => d.referralId === r.id && d.status !== "replaced") : [];
  const doc = archived ? undefined : (db.docs.find((d) => d.id === docId && d.referralId === r?.id) ?? docs[0]);
  useEffect(() => {
    if (doc && logged.current !== doc.id) { logged.current = doc.id; act.logDocAccess(doc.id, "doc.view"); }
  }, [doc, act]);
  if (r && archived) return <Screen title={L("Archived", "संग्रहीत")} back={`/admin/referral/?id=${r.id}`}><Banner tone="gray">{L("Documents for this referral are archived.", "इस रेफ़रल के दस्तावेज़ संग्रहीत हैं।")}</Banner><Btn block href={`/admin/archive/view/?id=${r.id}`}>{L("Open archived documents", "संग्रहीत दस्तावेज़ खोलें")}</Btn></Screen>;
  if (!r || !doc) return <RefNotFound />;
  const i = docs.findIndex((d) => d.id === doc.id);
  const history = db.docs.filter((d) => d.referralId === r.id && d.reqId === doc.reqId && d.id !== doc.id);
  const go = (d?: (typeof docs)[number]) => d && router.replace(`/admin/referral/doc/?id=${r.id}&doc=${d.id}`);
  const download = async () => {
    act.logDocAccess(doc.id, "doc.download");
    const b = await loadBlob(`${doc.id}#0`);
    if (!b) return toast(L("Sample document – no file stored", "नमूना दस्तावेज़ – फ़ाइल नहीं"), "error");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = doc.fileName;
    a.click();
  };
  return (
    <Screen title={doc.reqName} back={`/admin/referral/?id=${r.id}`} sub={`${r.id} · ${i + 1}/${docs.length}`}
      footer={doc.status === "uploaded" ? <div className="grid grid-cols-2 gap-2">
        <Btn variant="danger-outline" icon={RefreshCw} onClick={() => setAsk(true)} data-testid="doc-reupload">{L("Request re-upload", "फिर से अपलोड माँगें")}</Btn>
        <Btn icon={CheckCircle2} onClick={() => { act.reviewDoc(doc.id, true); toast(L("Document approved", "दस्तावेज़ स्वीकृत")); go(docs.find((d, j) => j > i && d.status === "uploaded")); }} data-testid="doc-approve">{L("Approve", "स्वीकारें")}</Btn>
      </div> : undefined}>
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          <button aria-label="Zoom out" onClick={() => setZoom(Math.max(0.5, zoom - 0.25))} className="rounded-lg border border-line bg-white p-2"><ZoomOut className="size-4" /></button>
          <button aria-label="Zoom in" onClick={() => setZoom(Math.min(3, zoom + 0.25))} className="rounded-lg border border-line bg-white p-2"><ZoomIn className="size-4" /></button>
          <button aria-label="Rotate" onClick={() => setRot((rot + 90) % 360)} className="rounded-lg border border-line bg-white p-2"><RotateCw className="size-4" /></button>
          <button aria-label="Download" onClick={download} className="rounded-lg border border-line bg-white p-2"><Download className="size-4" /></button>
        </div>
        <div className="flex gap-1">
          <button aria-label="Previous document" disabled={i <= 0} onClick={() => go(docs[i - 1])} className="rounded-lg border border-line bg-white p-2 disabled:opacity-40"><ChevronLeft className="size-4" /></button>
          <button aria-label="Next document" disabled={i >= docs.length - 1} onClick={() => go(docs[i + 1])} className="rounded-lg border border-line bg-white p-2 disabled:opacity-40"><ChevronRight className="size-4" /></button>
        </div>
      </div>
      <div className="overflow-auto rounded-xl bg-slate-800 p-3"><DocPages id={doc.id} hasBlob={doc.hasBlob} pages={doc.pages} name={doc.reqName} rotate={rot} zoom={zoom} /></div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Pill tone={doc.status === "approved" ? "green" : doc.status === "reupload" ? "red" : "blue"}>{doc.status}</Pill>
        {doc.fileName} · {fmtSize(doc.size)} · {doc.pages} {L("page(s)", "पेज")} · {userName(doc.uploadedBy)} · {fmtDateTime(doc.uploadedAt)}
      </div>
      {doc.reason ? <Banner tone="red">{doc.reason}</Banner> : null}
      {history.length ? <div className="text-xs text-muted"><History className="mr-1 inline size-3" />{L("Previous versions", "पिछले संस्करण")}: {history.map((h) => `${fmtDateTime(h.uploadedAt)} (${h.status}${h.reason ? `: ${h.reason}` : ""})`).join(" · ")}</div> : null}
      <p className="text-center text-[11px] text-muted">{L("Views and downloads are recorded in the document access history.", "देखना और डाउनलोड दस्तावेज़ एक्सेस इतिहास में दर्ज होता है।")}</p>
      <Modal open={ask} onClose={() => setAsk(false)} title={L("Request re-upload", "फिर से अपलोड माँगें")}>
        <Field label={L("Reason (shown to partner)", "कारण (पार्टनर को दिखेगा)")} required><TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="reupload-reason" /></Field>
        <div className="mt-2 flex flex-wrap gap-1">{["Image is blurry – please upload a clearer copy", "Document is cut off – all 4 corners must be visible", "Wrong document uploaded", "Document has expired"].map((x) => <button key={x} onClick={() => setReason(x)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{x}</button>)}</div>
        <Btn variant="danger" block className="mt-4" disabled={reason.trim().length < 5} onClick={() => { act.reviewDoc(doc.id, false, reason.trim()); setAsk(false); toast(L("Partner notified", "पार्टनर को सूचित किया")); }} data-testid="reupload-confirm">{L("Send request", "अनुरोध भेजें")}</Btn>
      </Modal>
    </Screen>
  );
}

export default function DocReview() {
  return <Staff p="documents" what="document review"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
