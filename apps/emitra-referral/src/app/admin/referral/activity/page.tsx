"use client";

import { Suspense, useState } from "react";
import { Lock } from "lucide-react";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { Btn, Chips, Field, Screen, TextArea, fmtDateTime, toast } from "@/components/ui";

/** Screen 69 – Referral Activity Log (who changed what, when, internal notes, status history) */
function Inner() {
  const { db, r, act, L, userName } = useAdminReferral();
  const [f, setF] = useState<"all" | "stage" | "admin" | "partner" | "internal" | "docs">("all");
  const [note, setNote] = useState("");
  if (!r) return <RefNotFound />;
  const docEvents = db.audit.filter((a) => a.entity === "document" && a.detail.includes(r.id)).map((a) => ({ at: a.at, by: a.actor, text: `${a.action.replace("doc.", "Document ")}: ${a.detail}${a.reason ? ` – ${a.reason}` : ""}`, kind: "docs" as const, internal: true }));
  const items = [...r.activity.map((a) => ({ ...a, kind: a.kind as string })), ...docEvents]
    .filter((a) => f === "all" || (f === "internal" ? a.internal : a.kind === f))
    .sort((a, b) => b.at - a.at);
  return (
    <Screen title={L("Activity Log", "गतिविधि लॉग")} back={`/admin/referral/?id=${r.id}`} sub={r.id}>
      <Chips value={f} onChange={setF} options={[{ value: "all", label: L("All", "सभी") }, { value: "stage", label: L("Stages", "चरण") }, { value: "admin", label: L("Admin", "एडमिन") }, { value: "partner", label: L("Partner", "पार्टनर") }, { value: "internal", label: L("Internal", "आंतरिक") }, { value: "docs", label: L("Documents", "दस्तावेज़") }]} />
      <ol className="relative ml-2 border-l-2 border-line pl-5">
        {items.map((a, i) => (
          <li key={i} className="mb-4">
            <span className={`absolute -left-[7px] mt-1.5 size-3 rounded-full ${a.kind === "stage" ? "bg-blue" : a.kind === "partner" ? "bg-green" : a.kind === "system" ? "bg-slate-400" : a.kind === "docs" ? "bg-purple" : "bg-warning"}`} />
            <div className="text-sm">{a.text} {a.internal ? <Lock className="inline size-3 text-muted" aria-label="internal" /> : null}</div>
            <div className="text-xs text-muted">{userName(a.by)} · {fmtDateTime(a.at)}</div>
          </li>
        ))}
      </ol>
      <Field label={L("Add internal note", "आंतरिक नोट जोड़ें")}><TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <Btn variant="outline" block disabled={!note.trim()} onClick={() => { act.addNote(r.id, note.trim()); setNote(""); toast(L("Note added", "नोट जोड़ा")); }}>{L("Add note", "नोट जोड़ें")}</Btn>
    </Screen>
  );
}

export default function Activity() {
  return <Staff p="referrals" what="activity"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
