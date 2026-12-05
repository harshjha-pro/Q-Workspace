"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, XCircle, Archive } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Btn, Chips, Empty, Field, Modal, Pill, Screen, TextArea, ago, fmtDateTime, toast } from "@/components/ui";

/** Screen 129 – Archived Document Access Requests (admin review: approve / reject) */
export default function ArchiveRequests() {
  const { db, act, L, partnerOf, userName } = useAdmin();
  const [f, setF] = useState<"pending" | "approved" | "rejected">("pending");
  const [decide, setDecide] = useState<{ id: string; approve: boolean } | null>(null);
  const [note, setNote] = useState("");
  const list = db.archiveRequests.filter((a) => a.status === f);
  return (
    <Staff p="documents" what="archive access requests">
      <Screen title={L("Archive Access Requests", "आर्काइव एक्सेस अनुरोध")} back="/admin/archive/">
        <Chips value={f} onChange={setF} options={[{ value: "pending", label: `${L("Pending", "लंबित")} (${db.archiveRequests.filter((a) => a.status === "pending").length})` }, { value: "approved", label: L("Approved", "स्वीकृत") }, { value: "rejected", label: L("Rejected", "अस्वीकृत") }]} />
        {list.length ? list.map((a) => (
          <div key={a.id} className="card p-4" data-testid="archive-req">
            <div className="flex items-start justify-between gap-2">
              <div><Link href={`/admin/referral/?id=${a.referralId}`} className="font-semibold text-blue">{a.referralId}</Link><div className="text-xs text-muted">{partnerOf(a.partnerId)?.centreName} · {userName(a.requestedBy)} · {ago(a.at)}</div></div>
              <Pill tone={a.status === "approved" ? "green" : a.status === "rejected" ? "red" : "orange"}>{a.status}</Pill>
            </div>
            <p className="mt-2 rounded-xl bg-canvas p-2.5 text-sm">“{a.reason}”</p>
            {a.decidedAt ? <div className="mt-1 text-xs text-muted">{userName(a.decidedBy)} · {fmtDateTime(a.decidedAt)}{a.note ? ` – ${a.note}` : ""}</div> : null}
            {a.status === "pending" ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Btn variant="danger-outline" className="min-h-10" icon={XCircle} onClick={() => setDecide({ id: a.id, approve: false })}>{L("Reject", "अस्वीकारें")}</Btn>
                <Btn className="min-h-10" icon={CheckCircle2} onClick={() => setDecide({ id: a.id, approve: true })} data-testid="archive-approve">{L("Approve", "स्वीकारें")}</Btn>
              </div>
            ) : null}
          </div>
        )) : <Empty icon={Archive} title={L("No requests", "कोई अनुरोध नहीं")} />}
        <Modal open={!!decide} onClose={() => setDecide(null)} title={decide?.approve ? L("Approve access", "पहुँच स्वीकारें") : L("Reject request", "अनुरोध अस्वीकारें")}>
          <p className="mb-2 text-sm text-muted">{decide?.approve ? L("The partner gets one-time access to view the archived documents for 7 days. Views are logged.", "पार्टनर को 7 दिन के लिए संग्रहीत दस्तावेज़ देखने की पहुँच मिलेगी। देखना लॉग होगा।") : L("The partner will see your note.", "पार्टनर आपका नोट देखेगा।")}</p>
          <Field label={L("Note", "नोट")} required={!decide?.approve}><TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          <Btn variant={decide?.approve ? "primary" : "danger"} block className="mt-3" disabled={!decide?.approve && note.trim().length < 3} onClick={() => { act.decideArchiveRequest(decide!.id, decide!.approve, note.trim()); setDecide(null); setNote(""); toast(L("Decision sent to partner", "निर्णय पार्टनर को भेजा")); }} data-testid="archive-decide">{L("Confirm", "पुष्टि करें")}</Btn>
        </Modal>
      </Screen>
    </Staff>
  );
}
