"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { UserPlus, ListChecks, CheckCircle2 } from "lucide-react";
import { useAdmin, Staff, VIEWS, AdminRefRow, type QueueView } from "@/components/admin";
import { Btn, Chips, Field, Modal, Screen, Select, TextArea, toast } from "@/components/ui";

/** Screen 68 – Bulk Referral Actions */
function Inner() {
  const { db, me, act, staff, L } = useAdmin();
  const sp = useSearchParams();
  const [view, setView] = useState<QueueView>((sp.get("view") as QueueView) || "new");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<null | "assign" | "accept" | "stage">(null);
  const [to, setTo] = useState(me.id);
  const [note, setNote] = useState("");
  const now = Date.now();
  const v = VIEWS.find((x) => x.id === view)!;
  const list = useMemo(() => db.referrals.filter((r) => v.test(r, me, now)).sort((a, b) => b.submittedAt - a.submittedAt).slice(0, 60), [db.referrals, v, me, now]);
  const chosen = [...sel].map((id) => db.referrals.find((r) => r.id === id)!).filter(Boolean);
  const toggle = (id: string, on: boolean) => setSel((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  const done = (msg: string) => { toast(msg); setSel(new Set()); setModal(null); setNote(""); };
  const acceptable = chosen.filter((r) => r.status === "submitted");
  const advanceable = chosen.filter((r) => r.status === "in_progress" || r.status === "accepted");
  return (
    <Screen title={L("Bulk Actions", "बल्क कार्रवाई")} back="/admin/queue/" sub={`${sel.size} ${L("selected", "चयनित")}`}
      footer={<div className="grid grid-cols-3 gap-2">
        <Btn variant="outline" disabled={!sel.size} icon={UserPlus} onClick={() => setModal("assign")} data-testid="bulk-assign">{L("Assign", "असाइन")}</Btn>
        <Btn variant="outline" disabled={!acceptable.length} icon={CheckCircle2} onClick={() => setModal("accept")}>{L("Accept", "स्वीकारें")}</Btn>
        <Btn variant="outline" disabled={!advanceable.length} icon={ListChecks} onClick={() => setModal("stage")}>{L("Next stage", "अगला चरण")}</Btn>
      </div>}>
      <Chips value={view} onChange={(x) => { setView(x); setSel(new Set()); }} options={VIEWS.filter((x) => x.id !== "completed" && x.id !== "rejected").map((x) => ({ value: x.id, label: L(x.en, x.hi) }))} />
      <div className="flex justify-between text-sm">
        <button className="font-semibold text-blue" onClick={() => setSel(new Set(list.map((r) => r.id)))}>{L("Select all", "सभी चुनें")} ({list.length})</button>
        {sel.size ? <button className="text-muted" onClick={() => setSel(new Set())}>{L("Clear", "हटाएँ")}</button> : null}
      </div>
      <div className="card divide-y divide-line overflow-hidden p-0">{list.map((r) => <AdminRefRow key={r.id} r={r} selectable selected={sel.has(r.id)} onSelect={(on) => toggle(r.id, on)} />)}</div>
      <Modal open={modal === "assign"} onClose={() => setModal(null)} title={`${L("Assign", "असाइन")} ${sel.size} ${L("referrals", "रेफ़रल")}`}>
        <div className="space-y-3">
          <Field label={L("Staff member", "स्टाफ़ सदस्य")}><Select value={to} onChange={(e) => setTo(e.target.value)} options={staff.filter((s) => s.role === "admin_owner" || s.staffPerms?.referrals).map((s) => ({ value: s.id, label: `${s.name}${s.id === me.id ? " (me)" : ""} · ${db.referrals.filter((r) => r.assignedTo === s.id && ["submitted", "in_progress", "needs_action", "accepted"].includes(r.status)).length} open` }))} /></Field>
          <Field label={L("Note (optional)", "नोट (वैकल्पिक)")}><TextArea value={note} onChange={(e) => setNote(e.target.value)} rows={2} /></Field>
          <Btn block onClick={() => { act.assign([...sel], to, note); done(L("Referrals assigned", "रेफ़रल असाइन किए गए")); }} data-testid="bulk-assign-confirm">{L("Assign", "असाइन करें")}</Btn>
        </div>
      </Modal>
      <Modal open={modal === "accept"} onClose={() => setModal(null)} title={L("Accept referrals", "रेफ़रल स्वीकारें")}>
        <p className="text-sm text-muted">{acceptable.length} {L("new referrals will be accepted. Partners are notified.", "नए रेफ़रल स्वीकार होंगे। पार्टनर को सूचना जाएगी।")}</p>
        <Btn block className="mt-4" onClick={() => { acceptable.forEach((r) => act.acceptReferral(r.id)); done(L("Accepted", "स्वीकृत")); }}>{L("Accept", "स्वीकारें")} {acceptable.length}</Btn>
      </Modal>
      <Modal open={modal === "stage"} onClose={() => setModal(null)} title={L("Move to next stage", "अगले चरण पर ले जाएँ")}>
        <p className="text-sm text-muted">{advanceable.length} {L("referrals will move one stage forward (the last stage completes the case and confirms commission).", "रेफ़रल एक चरण आगे बढ़ेंगे (अंतिम चरण पर मामला पूर्ण होगा और कमीशन पुष्ट होगा)।")}</p>
        <Btn block className="mt-4" onClick={() => {
          for (const r of advanceable) {
            const s = db.services.find((x) => x.id === r.lines[0].serviceId)!;
            const next = r.stageIndex + 1;
            if (next >= s.stages.length - 1) act.updateStage(r.id, s.stages.length - 1, { label: "Completed", notify: true, note: "Bulk update", complete: true });
            else act.updateStage(r.id, next, { label: s.stages[next].customerLabel, notify: true, note: "Bulk update" });
          }
          done(L("Stages updated", "चरण अपडेट"));
        }}>{L("Update", "अपडेट करें")} {advanceable.length}</Btn>
      </Modal>
    </Screen>
  );
}

export default function Bulk() {
  return <Staff p="referrals" what="bulk actions"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
