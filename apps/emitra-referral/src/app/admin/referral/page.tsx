"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { Phone, Car, Store, Lock, CalendarClock, MessageSquare, History, FileWarning, ListOrdered, UserPlus, Archive, Eye, XCircle, CheckCircle2, Ban, Undo2 } from "lucide-react";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { StatusPill } from "@/components/partner";
import { StageTimeline } from "@/components/stages";
import { DocThumb } from "@/components/docs";
import { Banner, Btn, Card, Field, Input, KV, Modal, Pill, Screen, SectionTitle, TextArea, fmtDate, fmtDateTime, inr, toast } from "@/components/ui";
import { checklistOf, docAccessOf, isDelayed, referralTotalsOf, SOURCE_LABEL } from "@/lib/store/selectors";

/** Screen 63 – Referral Detail (admin) */
function Inner() {
  const { db, r, act, L, can, partnerOf, userName } = useAdminReferral();
  const [modal, setModal] = useState<null | "reject" | "eta" | "cancel">(null);
  const [reason, setReason] = useState("");
  const [eta, setEta] = useState("");
  if (!r) return <RefNotFound />;
  const p = partnerOf(r.partnerId)!;
  const t = referralTotalsOf(r);
  const list = checklistOf(db, r);
  const access = docAccessOf(db, r);
  const archived = access.access === "archived" || r.docsPurged;
  const open = ["submitted", "accepted", "in_progress", "needs_action"].includes(r.status);
  const close = () => { setModal(null); setReason(""); };
  return (
    <Screen title={r.id} back="/admin/queue/" sub={`${L("Submitted", "जमा")} ${fmtDateTime(r.submittedAt)}`}>
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div><div className="text-lg font-bold">{r.customer.name}</div><div className="text-sm text-muted">{r.lines.map((l) => l.serviceName).join(", ")}</div></div>
          <StatusPill status={r.status} delayed={isDelayed(r) && r.status === "in_progress"} />
        </div>
        <div className="mt-3 space-y-1.5 text-sm">
          <a href={`tel:${r.customer.mobile}`} className="flex items-center gap-2"><Phone className="size-4 text-blue" />+91 {r.customer.mobile}</a>
          <div className="flex items-center gap-2"><Car className="size-4 text-blue" />{r.vehicleNo}</div>
          <Link href={`/admin/partner/?id=${p.id}`} className="flex items-center gap-2"><Store className="size-4 text-blue" />{p.centreName} <span className="text-muted">({p.code})</span></Link>
          <Link href={`/admin/referral/assign/?id=${r.id}`} className="flex items-center gap-2"><UserPlus className="size-4 text-blue" />{r.assignedTo ? userName(r.assignedTo) : <span className="text-warning">{L("Unassigned – assign", "असाइन नहीं – असाइन करें")}</span>}</Link>
          <button onClick={() => { setEta(new Date(r.expectedAt).toISOString().slice(0, 10)); setReason(r.delayReason ?? ""); setModal("eta"); }} className="flex items-center gap-2"><CalendarClock className={`size-4 ${isDelayed(r) ? "text-warning" : "text-blue"}`} />{L("Expected", "अपेक्षित")} {fmtDate(r.expectedAt)} {isDelayed(r) ? <Pill tone="orange">{L("Delayed", "देरी")}</Pill> : null}</button>
        </div>
        {r.rejectionReason ? <div className="mt-3"><Banner tone="red">{L("Rejected", "अस्वीकृत")}: {r.rejectionReason}</Banner></div> : null}
        {r.cancelReason ? <div className="mt-3"><Banner tone="gray">{L("Cancelled", "रद्द")}: {r.cancelReason}</Banner></div> : null}
      </Card>
      {r.status === "submitted" ? (
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="danger-outline" icon={XCircle} onClick={() => setModal("reject")} data-testid="reject-ref">{L("Reject", "अस्वीकारें")}</Btn>
          <Btn icon={CheckCircle2} onClick={() => { act.acceptReferral(r.id); toast(L("Referral accepted", "रेफ़रल स्वीकृत")); }} data-testid="accept-ref">{L("Accept", "स्वीकारें")}</Btn>
        </div>
      ) : open ? (
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="dark" icon={ListOrdered} href={`/admin/referral/stage/?id=${r.id}`} data-testid="update-stage">{L("Update stage", "चरण अपडेट")}</Btn>
          <Btn variant="outline" icon={FileWarning} href={`/admin/referral/request/?id=${r.id}`}>{L("Request docs", "दस्तावेज़ माँगें")}</Btn>
        </div>
      ) : null}
      <Card>
        <SectionTitle>{L("Stages", "चरण")}</SectionTitle>
        <div className="mt-3"><StageTimeline db={db} r={r} /></div>
      </Card>
      <Card>
        <SectionTitle action={archived ? <Pill tone="gray">{L("Archived", "संग्रहीत")}</Pill> : null}>{L("Documents", "दस्तावेज़")}</SectionTitle>
        {archived ? (
          <Link href={`/admin/archive/view/?id=${r.id}`} className="mt-2 block"><Banner tone="gray" icon={Archive}>{L("Documents archived – admin-only access with reason ›", "दस्तावेज़ संग्रहीत – कारण सहित केवल एडमिन पहुँच ›")}</Banner></Link>
        ) : (
          <div className="mt-2 space-y-2">
            {list.map(({ req, doc }) => (
              <div key={req.id} className="flex items-center gap-3">
                {doc ? <DocThumb id={doc.id} hasBlob={doc.hasBlob} name={doc.fileName} className="size-11" /> : <span className="flex size-11 items-center justify-center rounded-lg border border-dashed border-line text-muted">—</span>}
                <div className="min-w-0 flex-1 text-sm"><div className="truncate font-medium">{req.name}{req.required ? "" : ` (${L("optional", "वैकल्पिक")})`}</div>
                  {doc ? <Pill tone={doc.status === "approved" ? "green" : doc.status === "reupload" ? "red" : "blue"}>{doc.status === "approved" ? L("Approved", "स्वीकृत") : doc.status === "reupload" ? L("Re-upload requested", "फिर से अपलोड माँगा") : L("To review", "समीक्षा करें")}</Pill> : <span className="text-xs text-muted">{L("Not uploaded", "अपलोड नहीं")}</span>}
                </div>
                {doc && can("documents") ? <Btn variant="outline" className="min-h-9 px-3 text-xs" icon={Eye} href={`/admin/referral/doc/?id=${r.id}&doc=${doc.id}`} data-testid={`review-${req.name}`}>{L("Review", "देखें")}</Btn> : null}
              </div>
            ))}
            {r.docRequests.filter((q) => !q.resolvedAt).map((q) => <Banner key={q.id} tone="orange">{L("Requested", "माँगा")}: <b>{q.name}</b> – {q.reason} ({L("due", "देय")} {fmtDate(q.deadline)})</Banner>)}
          </div>
        )}
      </Card>
      <Card>
        <SectionTitle>{L("Money", "राशि")}</SectionTitle>
        {r.lines.map((l) => (
          <div key={l.serviceId} className="mt-2 rounded-xl bg-canvas p-2.5 text-xs">
            <div className="font-semibold text-ink">{l.serviceName}</div>
            <div className="text-muted">{L("Fee", "शुल्क")} {inr(l.serviceFee)} · {L("Govt", "सरकारी")} {inr(l.governmentFee)} · <Lock className="inline size-3" /> {l.lockedRate}% ({SOURCE_LABEL[l.rateSource]}) = {inr(l.commission)}</div>
          </div>
        ))}
        <div className="mt-2">
          <KV k={L("Collected by partner", "पार्टनर द्वारा प्राप्त")} v={inr(r.amountCollected)} />
          <KV k={L("Partner commission", "पार्टनर कमीशन")} v={`${inr(t.commission)} · ${r.completedAt && r.status !== "cancelled" ? L("confirmed", "पुष्ट") : r.status === "cancelled" ? L("reversed", "रिवर्स") : L("on completion", "पूर्ण होने पर")}`} tone="green" />
          <KV k={L("Partner remits", "पार्टनर जमा करेगा")} v={inr(t.toRemit)} strong />
          <KV k={L("Consent", "सहमति")} v={`${fmtDateTime(r.consentAt)} (${r.consentLang === "hi" ? "हिंदी" : "English"})`} />
        </div>
      </Card>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <Link href={`/admin/referral/messages/?id=${r.id}`} className="card p-3"><MessageSquare className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Messages", "संदेश")} ({r.messages.length})</div></Link>
        <Link href={`/admin/referral/activity/?id=${r.id}`} className="card p-3"><History className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Activity log", "गतिविधि लॉग")}</div></Link>
        <Link href={`/admin/referral/assign/?id=${r.id}`} className="card p-3"><UserPlus className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Assign", "असाइन")}</div></Link>
      </div>
      {open ? <Btn variant="ghost" block icon={Ban} onClick={() => setModal("cancel")}>{L("Cancel referral", "रेफ़रल रद्द करें")}</Btn> : null}
      {r.completedAt && r.status !== "cancelled" && can("settlements") ? <Btn variant="ghost" block icon={Undo2} href={`/admin/settlements/reversals/?ref=${r.id}`}>{L("Reverse commission (refund / cancellation)", "कमीशन रिवर्स करें (रिफंड / रद्द)")}</Btn> : null}

      <Modal open={modal === "reject"} onClose={close} title={L("Reject referral", "रेफ़रल अस्वीकारें")}>
        <Field label={L("Reason (shown to partner)", "कारण (पार्टनर को दिखेगा)")} required><TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="reject-reason" /></Field>
        <div className="mt-2 flex flex-wrap gap-1">{["Vehicle under hypothecation – NOC required", "Documents do not match vehicle", "Service not available for this RTO"].map((x) => <button key={x} onClick={() => setReason(x)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{x}</button>)}</div>
        <Btn variant="danger" block className="mt-4" disabled={reason.trim().length < 5} onClick={() => { act.rejectReferral(r.id, reason.trim()); toast(L("Referral rejected", "रेफ़रल अस्वीकृत")); close(); }} data-testid="reject-confirm">{L("Reject", "अस्वीकारें")}</Btn>
      </Modal>
      <Modal open={modal === "eta"} onClose={close} title={L("Expected completion", "अपेक्षित पूर्णता")}>
        <div className="space-y-3">
          <Field label={L("Expected date", "अपेक्षित तिथि")}><Input type="date" value={eta} onChange={(e) => setEta(e.target.value)} /></Field>
          <Field label={L("Delay explanation (shown to partner)", "देरी का कारण (पार्टनर को दिखेगा)")}><TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <Btn block disabled={!eta} onClick={() => { act.setEta(r.id, new Date(`${eta}T18:00:00+05:30`).getTime(), reason.trim()); toast(L("Expected date updated", "अपेक्षित तिथि अपडेट")); close(); }}>{L("Save & notify partner", "सहेजें और सूचित करें")}</Btn>
        </div>
      </Modal>
      <Modal open={modal === "cancel"} onClose={close} title={L("Cancel referral", "रेफ़रल रद्द करें")}>
        <Field label={L("Reason", "कारण")} required><TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <Btn variant="danger" block className="mt-4" disabled={reason.trim().length < 5} onClick={() => { act.cancelReferral(r.id, reason.trim()); toast(L("Referral cancelled", "रेफ़रल रद्द")); close(); }}>{L("Cancel referral", "रेफ़रल रद्द करें")}</Btn>
      </Modal>
    </Screen>
  );
}

export default function AdminReferral() {
  return <Staff p="referrals" what="referrals"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
