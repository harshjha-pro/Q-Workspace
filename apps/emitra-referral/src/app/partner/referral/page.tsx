"use client";

import Link from "next/link";
import { useState } from "react";
import { Share2, User, Phone, Car, Hash, Lock, IndianRupee, CalendarClock, ListOrdered, MessageSquare, History, Upload, Archive, Eye, AlertTriangle, ChevronRight } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { StatusPill } from "@/components/partner";
import { Banner, Btn, Card, KV, Modal, Pill, Screen, SectionTitle, fmtDate, fmtDateTime, inr } from "@/components/ui";
import { StageTimeline } from "@/components/stages";
import { DocPages, DocThumb } from "@/components/docs";
import { checklistOf, docAccessOf, isDelayed, referralTotalsOf, SOURCE_LABEL } from "@/lib/store/selectors";
import type { Doc } from "@/lib/store/types";

/** Screen 26 – Referral Details */
export default function ReferralDetails() {
  const { db, r, L, can, act } = usePartnerReferral();
  const [view, setView] = useState<Doc | null>(null);
  if (!r) return <NotFound />;
  const t = referralTotalsOf(r);
  const access = docAccessOf(db, r);
  const list = checklistOf(db, r);
  const openReq = r.docRequests.filter((q) => !q.resolvedAt);
  const delayed = isDelayed(r);
  const unreadMsgs = r.messages.filter((m) => m.side === "admin").length;
  const open = (d: Doc) => { act.logDocAccess(d.id, "doc.view"); setView(d); };
  return (
    <Screen title={L("Referral Tracking", "रेफ़रल ट्रैकिंग")} back="/partner/referrals/" right={<Link aria-label="Share status" href={`/partner/referral/share/?id=${r.id}`} className="rounded-full p-2 hover:bg-white/10"><Share2 className="size-5" /></Link>}>
      <Card>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xl font-bold" data-testid="ref-id">{r.id}</div>
            <div className="text-sm text-muted">{r.customer.name} · {r.lines.map((l) => l.serviceName).join(", ")}</div>
          </div>
          <StatusPill status={r.status} delayed={delayed && r.status === "in_progress"} />
        </div>
        {r.status === "rejected" ? <Link href={`/partner/referral/rejected/?id=${r.id}`} className="mt-3 block"><Banner tone="red" icon={AlertTriangle}>{L("Rejected:", "अस्वीकृत:")} {r.rejectionReason} › </Banner></Link> : null}
        {openReq.length ? <Link href={`/partner/referral/request/?id=${r.id}`} className="mt-3 block"><Banner tone="orange" icon={Upload}>{openReq.length} {L("document request(s) – upload now", "दस्तावेज़ अनुरोध – अभी अपलोड करें")} ›</Banner></Link> : null}
      </Card>
      <Card>
        <SectionTitle action={<Link href={`/partner/referral/stages/?id=${r.id}`} className="text-xs font-semibold text-blue">{L("Full tracker", "पूरा ट्रैकर")} ›</Link>}>{L("Status", "स्थिति")}</SectionTitle>
        <div className="mt-3"><StageTimeline db={db} r={r} /></div>
        <Btn variant="outline" block className="mt-4" icon={Share2} href={`/partner/referral/share/?id=${r.id}`}>{L("Share Status", "स्थिति साझा करें")}</Btn>
      </Card>
      <Card>
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center gap-2"><User className="size-4 text-blue" />{r.customer.name}</div>
          <div className="flex items-center gap-2"><Phone className="size-4 text-blue" />+91 {r.customer.mobile}</div>
          <div className="flex items-center gap-2"><Car className="size-4 text-blue" />{r.vehicleNo}</div>
          <div className="flex items-center gap-2"><Hash className="size-4 text-blue" />{r.id} · {L("Submitted", "जमा")} {fmtDateTime(r.submittedAt)}</div>
          <Link href={`/partner/referral/eta/?id=${r.id}`} className="flex items-center gap-2"><CalendarClock className={`size-4 ${delayed ? "text-warning" : "text-blue"}`} />{L("Expected", "अपेक्षित")} {fmtDate(r.expectedAt)} {delayed ? <Pill tone="orange">{L("Delayed", "देरी")}</Pill> : null}<ChevronRight className="ml-auto size-4 text-muted" /></Link>
        </div>
      </Card>
      {can("view_earnings") ? (
        <Card>
          <SectionTitle>{L("Money", "राशि")}</SectionTitle>
          {r.lines.map((l) => (
            <div key={l.serviceId} className="mt-2 rounded-xl bg-canvas p-2.5 text-xs">
              <div className="font-semibold text-ink">{l.serviceName}</div>
              <div className="text-muted">{L("Fee", "शुल्क")} {inr(l.serviceFee)} · {L("Govt", "सरकारी")} {inr(l.governmentFee)} · <span className="inline-flex items-center gap-1"><Lock className="size-3" />{l.lockedRate}% {L("locked", "लॉक")}</span> ({SOURCE_LABEL[l.rateSource]})</div>
            </div>
          ))}
          <div className="mt-2">
            <KV k={L("Amount collected", "प्राप्त राशि")} v={inr(r.amountCollected)} />
            <KV k={L("Commission", "कमीशन")} v={`${inr(t.commission)}${r.completedAt && r.status !== "cancelled" ? ` · ${L("confirmed", "पुष्ट")}` : ` · ${L("on completion", "पूर्ण होने पर")}`}`} tone="green" />
            <KV k={L("To remit", "जमा करनी")} v={inr(t.toRemit)} strong />
          </div>
        </Card>
      ) : null}
      <Card>
        <SectionTitle action={access.access === "open" && access.archivesAt ? <span className="text-xs text-muted">{L("Access until", "पहुँच")} {fmtDate(access.archivesAt)}</span> : null}>{L("Documents", "दस्तावेज़")}</SectionTitle>
        {access.access === "archived" || r.docsPurged ? (
          <Link href={`/partner/referral/archived/?id=${r.id}`} className="mt-2 block"><Banner tone="gray" icon={Archive}>{L("Documents are archived (90 days after completion). Request admin access ›", "दस्तावेज़ संग्रहीत हैं (पूर्ण होने के 90 दिन बाद)। एडमिन से अनुमति माँगें ›")}</Banner></Link>
        ) : (
          <div className="mt-2 space-y-2">
            {list.map(({ req, doc }) => (
              <div key={req.id} className="flex items-center gap-3">
                {doc ? <DocThumb id={doc.id} hasBlob={doc.hasBlob} name={doc.fileName} className="size-11" /> : <span className="flex size-11 items-center justify-center rounded-lg border border-dashed border-line text-muted">—</span>}
                <div className="min-w-0 flex-1 text-sm"><div className="truncate font-medium">{req.name}</div>
                  {doc ? <Pill tone={doc.status === "approved" ? "green" : doc.status === "reupload" ? "red" : "blue"}>{doc.status === "approved" ? L("Approved", "स्वीकृत") : doc.status === "reupload" ? L("Re-upload", "फिर से अपलोड") : L("Uploaded", "अपलोड")}</Pill> : <span className="text-xs text-muted">{req.required ? L("Missing", "बाकी") : L("Optional", "वैकल्पिक")}</span>}
                </div>
                {doc?.status === "reupload" && can("upload_documents") ? <Btn variant="outline" className="min-h-9 px-3 text-xs" href={`/partner/referral/correction/?id=${r.id}&doc=${doc.id}`}>{L("Fix", "ठीक करें")}</Btn>
                  : doc ? <button aria-label={`View ${req.name}`} onClick={() => open(doc)} className="rounded-full p-2 text-blue hover:bg-sky"><Eye className="size-4" /></button>
                  : can("upload_documents") && !["rejected", "cancelled"].includes(r.status) ? <Btn variant="outline" className="min-h-9 px-3 text-xs" href={`/partner/referral/upload/?id=${r.id}&req=${req.id}`}>{L("Upload", "अपलोड")}</Btn> : null}
              </div>
            ))}
          </div>
        )}
      </Card>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <Link href={`/partner/referral/messages/?id=${r.id}`} className="card p-3"><MessageSquare className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Messages", "संदेश")} {unreadMsgs ? `(${unreadMsgs})` : ""}</div></Link>
        <Link href={`/partner/referral/activity/?id=${r.id}`} className="card p-3"><History className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Activity", "गतिविधि")}</div></Link>
        <Link href={`/partner/referral/stages/?id=${r.id}`} className="card p-3"><ListOrdered className="mx-auto size-5 text-blue" /><div className="mt-1">{L("Stages", "चरण")}</div></Link>
      </div>
      {can("view_earnings") ? <div className="flex items-center justify-center gap-1 text-xs text-muted"><IndianRupee className="size-3" />{L("Financial record is permanent, even after documents are archived.", "वित्तीय रिकॉर्ड स्थायी है, दस्तावेज़ संग्रहीत होने के बाद भी।")}</div> : null}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.reqName ?? ""}>
        {view ? <><DocPages id={view.id} hasBlob={view.hasBlob} pages={view.pages} name={view.reqName} /><p className="mt-2 text-center text-xs text-muted">{L("This view is logged.", "यह देखना लॉग किया गया है।")}</p></> : null}
      </Modal>
    </Screen>
  );
}
