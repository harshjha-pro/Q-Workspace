"use client";

import { useState } from "react";
import { Megaphone, Plus, Eye } from "lucide-react";
import { useAdmin, useDues, Staff } from "@/components/admin";
import { Btn, Card, Chips, Empty, Field, Input, Modal, Pill, Progress, Screen, TextArea, fmtDate, toast } from "@/components/ui";

/** Screen 124 – Announcements (create notices, effective dates, seen-by counts) */
export default function Announcements() {
  const { db, act, L, userName } = useAdmin();
  const dues = useDues();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", message: "", audience: "all" as "all" | "active" | "overdue", from: new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10) });
  const audienceSize = (a: "all" | "active" | "overdue") => {
    const pids = a === "overdue" ? dues.filter((d) => d.overdue.length).map((d) => d.p.id) : db.partners.filter((p) => a === "all" ? p.status !== "deactivated" : p.status === "active").map((p) => p.id);
    return db.users.filter((u) => u.partnerId && pids.includes(u.partnerId) && u.active).length;
  };
  const create = () => {
    act.createAnnouncement({ title: f.title.trim(), message: f.message.trim(), audience: f.audience, effectiveFrom: new Date(`${f.from}T00:00:00+05:30`).getTime() });
    toast(L("Announcement published", "घोषणा प्रकाशित"));
    setOpen(false);
    setF({ ...f, title: "", message: "" });
  };
  return (
    <Staff p="partners" what="announcements">
      <Screen title={L("Announcements", "घोषणाएँ")} back="/admin/more/" right={<button aria-label="New announcement" onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-white/10"><Plus className="size-5" /></button>}>
        {db.announcements.length ? db.announcements.map((a) => {
          const size = Math.max(1, audienceSize(a.audience));
          const live = a.effectiveFrom <= Date.now();
          return (
            <Card key={a.id} data-testid="announcement">
              <div className="flex items-start justify-between gap-2"><div className="font-semibold">{a.title}</div><Pill tone={live ? "green" : "orange"}>{live ? L("Live", "सक्रिय") : `${L("From", "से")} ${fmtDate(a.effectiveFrom)}`}</Pill></div>
              <p className="mt-1 text-sm text-muted">{a.message}</p>
              <div className="mt-3 flex items-center gap-2 text-xs text-muted"><Eye className="size-3.5" />{L("Seen by", "देखा")} <b className="text-ink">{a.seenBy.length}</b> / {size} · {a.audience}</div>
              <div className="mt-1"><Progress value={Math.min(100, (a.seenBy.length / size) * 100)} tone="blue" /></div>
              <div className="mt-1 text-[11px] text-muted">{userName(a.by)} · {fmtDate(a.createdAt)}</div>
            </Card>
          );
        }) : <Empty icon={Megaphone} title={L("No announcements yet", "अभी कोई घोषणा नहीं")} />}
        <Btn block icon={Megaphone} onClick={() => setOpen(true)} data-testid="new-announcement">{L("New announcement", "नई घोषणा")}</Btn>
        <Modal open={open} onClose={() => setOpen(false)} title={L("New announcement", "नई घोषणा")}>
          <div className="space-y-3">
            <Field label={L("Title", "शीर्षक")} required><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-testid="ann-title" /></Field>
            <Field label={L("Message", "संदेश")} required><TextArea rows={4} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} data-testid="ann-message" /></Field>
            <div className="text-sm font-medium">{L("Audience", "दर्शक")}</div>
            <Chips value={f.audience} onChange={(v) => setF({ ...f, audience: v })} options={[{ value: "all", label: L("All partners", "सभी पार्टनर") }, { value: "active", label: L("Active", "सक्रिय") }, { value: "overdue", label: L("Overdue", "बकाया") }]} />
            <div className="text-xs text-muted">{audienceSize(f.audience)} {L("users will see it", "यूज़र देखेंगे")}</div>
            <Field label={L("Effective from", "कब से")}><Input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
            <Btn block disabled={f.title.trim().length < 3 || f.message.trim().length < 5} onClick={create} data-testid="ann-publish">{L("Publish", "प्रकाशित करें")}</Btn>
          </div>
        </Modal>
      </Screen>
    </Staff>
  );
}
