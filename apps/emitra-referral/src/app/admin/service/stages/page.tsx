"use client";

import { Suspense, useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, GripVertical } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminService, ServiceNotFound } from "@/components/admin-service";
import { Banner, Btn, Input, Screen, toast } from "@/components/ui";
import { uid } from "@/lib/store";
import type { Stage } from "@/lib/store/types";

/** Screen 86 – Service Stage Builder (add, reorder, configure) */
function Inner() {
  const { db, s, act, L } = useAdminService();
  const [stages, setStages] = useState<Stage[] | null>(s ? s.stages : null);
  if (!s || !stages) return <ServiceNotFound />;
  const inUse = db.referrals.filter((r) => r.lines[0].serviceId === s.id && ["submitted", "accepted", "in_progress", "needs_action"].includes(r.status)).length;
  const move = (i: number, d: -1 | 1) => { const n = [...stages]; [n[i], n[i + d]] = [n[i + d], n[i]]; setStages(n); };
  const upd = (i: number, p: Partial<Stage>) => setStages(stages.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const dirty = JSON.stringify(stages) !== JSON.stringify(s.stages);
  const valid = stages.length >= 2 && stages.every((x) => x.name.trim());
  return (
    <Screen title={L("Stage Builder", "चरण बिल्डर")} back={`/admin/service/edit/?id=${s.id}`} sub={s.nameEn}
      footer={<Btn block disabled={!dirty || !valid} onClick={() => { act.patchService(s.id, { stages: stages.map((x) => ({ ...x, name: x.name.trim(), customerLabel: x.customerLabel.trim() || x.name.trim() })) }, `stages updated (${stages.length})`); toast(L("Stages saved", "चरण सहेजे")); }} data-testid="stages-save">{L("Save stages", "चरण सहेजें")}</Btn>}>
      {inUse ? <Banner tone="orange">{inUse} {L("open referrals use this service. Reordering changes their current stage name; keep the last stage as Completed.", "खुले रेफ़रल इस सेवा का उपयोग करते हैं। क्रम बदलने से उनका वर्तमान चरण बदल सकता है; अंतिम चरण 'पूर्ण' रखें।")}</Banner> : null}
      <ol className="space-y-2">
        {stages.map((st, i) => (
          <li key={st.id} className="card flex items-center gap-2 p-3" data-testid={`stage-row-${i}`}>
            <GripVertical className="size-4 shrink-0 text-muted" />
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sky text-xs font-bold text-blue">{i + 1}</span>
            <Input aria-label={`Stage ${i + 1} name`} value={st.name} onChange={(e) => upd(i, { name: e.target.value })} className="min-h-10" />
            <div className="flex shrink-0 flex-col">
              <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="p-1 disabled:opacity-30"><ArrowUp className="size-4" /></button>
              <button aria-label="Move down" disabled={i === stages.length - 1} onClick={() => move(i, 1)} className="p-1 disabled:opacity-30"><ArrowDown className="size-4" /></button>
            </div>
            <button aria-label="Delete stage" disabled={stages.length <= 2} onClick={() => setStages(stages.filter((_, j) => j !== i))} className="p-1 text-danger disabled:opacity-30"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ol>
      <Btn variant="outline" block icon={Plus} onClick={() => setStages([...stages.slice(0, -1), { id: uid("st"), name: "", customerLabel: "", notifyPartner: true, notifyCustomer: false }, stages[stages.length - 1]])} data-testid="stage-add">{L("Add stage", "चरण जोड़ें")}</Btn>
      <p className="text-center text-xs text-muted">{L("New stages are inserted before the final stage. Customer labels and notifications are set on the next screen.", "नए चरण अंतिम चरण से पहले जुड़ते हैं। ग्राहक नाम और सूचनाएँ अगली स्क्रीन पर सेट करें।")}</p>
      <Btn variant="ghost" block href={`/admin/service/notify/?id=${s.id}`}>{L("Stage notification settings", "चरण सूचना सेटिंग")} ›</Btn>
    </Screen>
  );
}

export default function Stages() {
  return <Staff p="settings" what="service stages"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
