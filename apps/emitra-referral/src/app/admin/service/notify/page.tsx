"use client";

import { Suspense, useState } from "react";
import { Staff } from "@/components/admin";
import { useAdminService, ServiceNotFound } from "@/components/admin-service";
import { Btn, Card, Field, Input, Screen, Toggle, toast } from "@/components/ui";
import type { Stage } from "@/lib/store/types";

/** Screen 87 – Stage Notification Settings (customer-visible names and toggles) */
function Inner() {
  const { s, act, L } = useAdminService();
  const [stages, setStages] = useState<Stage[] | null>(s ? s.stages : null);
  if (!s || !stages) return <ServiceNotFound />;
  const upd = (i: number, p: Partial<Stage>) => setStages(stages.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <Screen title={L("Stage Notifications", "चरण सूचनाएँ")} back={`/admin/service/edit/?id=${s.id}`} sub={s.nameEn}
      footer={<Btn block disabled={JSON.stringify(stages) === JSON.stringify(s.stages)} onClick={() => { act.patchService(s.id, { stages }, "stage labels/notifications updated"); toast(L("Saved", "सहेजा")); }} data-testid="notify-save">{L("Save", "सहेजें")}</Btn>}>
      {stages.map((st, i) => (
        <Card key={st.id} className="space-y-1">
          <div className="text-xs font-semibold text-muted">{L("Stage", "चरण")} {i + 1}: {st.name}</div>
          <Field label={L("Customer-visible name", "ग्राहक को दिखने वाला नाम")}><Input value={st.customerLabel} onChange={(e) => upd(i, { customerLabel: e.target.value })} data-testid={`label-${i}`} /></Field>
          <Toggle label={L("Notify partner", "पार्टनर को सूचित करें")} checked={st.notifyPartner} onChange={(v) => upd(i, { notifyPartner: v })} />
          <Toggle label={L("Show on customer tracking page", "ग्राहक ट्रैकिंग पेज पर दिखाएँ")} checked={st.notifyCustomer} onChange={(v) => upd(i, { notifyCustomer: v })} />
        </Card>
      ))}
    </Screen>
  );
}

export default function Notify() {
  return <Staff p="settings" what="stage notifications"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
