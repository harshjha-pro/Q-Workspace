"use client";

import { Suspense, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminService, ServiceNotFound } from "@/components/admin-service";
import { Btn, Card, Input, Screen, Select, Toggle, toast } from "@/components/ui";
import { uid } from "@/lib/store";
import type { InfoField } from "@/lib/store/types";

const KINDS: { value: InfoField["kind"]; label: string }[] = [
  { value: "vehicle_no", label: "Vehicle number" }, { value: "chassis_no", label: "Chassis number" }, { value: "text", label: "Text" }, { value: "number", label: "Number" },
];

/** Screen 89 – Custom Information Fields */
function Inner() {
  const { s, act, L } = useAdminService();
  const [fields, setFields] = useState<InfoField[] | null>(s ? s.fields : null);
  if (!s || !fields) return <ServiceNotFound />;
  const upd = (i: number, p: Partial<InfoField>) => setFields(fields.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const valid = fields.every((f) => f.label.trim());
  return (
    <Screen title={L("Information Fields", "जानकारी फ़ील्ड")} back={`/admin/service/edit/?id=${s.id}`} sub={s.nameEn}
      footer={<Btn block disabled={!valid || JSON.stringify(fields) === JSON.stringify(s.fields)} onClick={() => { act.patchService(s.id, { fields: fields.map((f) => ({ ...f, label: f.label.trim(), key: f.key || f.label.trim().toLowerCase().replace(/\W+/g, "_") })) }, `information fields updated (${fields.length})`); toast(L("Fields saved", "फ़ील्ड सहेजे")); }} data-testid="fields-save">{L("Save fields", "फ़ील्ड सहेजें")}</Btn>}>
      {fields.map((f, i) => (
        <Card key={f.id} className={`space-y-1 ${f.enabled ? "" : "opacity-60"}`}>
          <div className="flex gap-2">
            <Input aria-label="Field label" value={f.label} onChange={(e) => upd(i, { label: e.target.value })} placeholder={L("Field label", "फ़ील्ड नाम")} />
            <button aria-label="Remove field" onClick={() => setFields(fields.filter((_, j) => j !== i))} className="p-2 text-danger"><Trash2 className="size-4" /></button>
          </div>
          <Select aria-label="Field type" value={f.kind} onChange={(e) => upd(i, { kind: e.target.value as InfoField["kind"] })} options={KINDS} />
          <Toggle label={L("Enabled", "सक्षम")} checked={f.enabled} onChange={(v) => upd(i, { enabled: v })} />
          <Toggle label={L("Required", "अनिवार्य")} checked={f.required} disabled={!f.enabled} onChange={(v) => upd(i, { required: v })} />
        </Card>
      ))}
      <Btn variant="outline" block icon={Plus} onClick={() => setFields([...fields, { id: uid("fl"), key: "", label: "", kind: "text", required: false, enabled: true }])} data-testid="field-add">{L("Add field", "फ़ील्ड जोड़ें")}</Btn>
      <Btn variant="ghost" block href={`/admin/service/preview/?id=${s.id}`}>{L("Preview partner form", "पार्टनर फ़ॉर्म पूर्वावलोकन")} ›</Btn>
    </Screen>
  );
}

export default function Fields() {
  return <Staff p="settings" what="information fields"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
