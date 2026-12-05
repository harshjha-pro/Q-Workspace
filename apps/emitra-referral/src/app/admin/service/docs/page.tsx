"use client";

import { Suspense, useState } from "react";
import { Plus, Trash2, ImagePlus, CheckCircle2 } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminService, ServiceNotFound } from "@/components/admin-service";
import { Btn, Card, Input, Screen, Toggle, toast } from "@/components/ui";
import { uid } from "@/lib/store";
import type { DocReq } from "@/lib/store/types";

const FORMATS = ["jpg", "png", "pdf"];

/** Screen 88 – Document Checklist Builder (required/optional, formats, sample images) */
function Inner() {
  const { s, act, L } = useAdminService();
  const [docs, setDocs] = useState<DocReq[] | null>(s ? s.docs : null);
  if (!s || !docs) return <ServiceNotFound />;
  const upd = (i: number, p: Partial<DocReq>) => setDocs(docs.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const valid = docs.every((d) => d.name.trim() && d.formats.length);
  return (
    <Screen title={L("Document Checklist", "दस्तावेज़ सूची")} back={`/admin/service/edit/?id=${s.id}`} sub={s.nameEn}
      footer={<Btn block disabled={!valid || JSON.stringify(docs) === JSON.stringify(s.docs)} onClick={() => { act.patchService(s.id, { docs: docs.map((d) => ({ ...d, name: d.name.trim() })) }, `document checklist updated (${docs.length})`); toast(L("Checklist saved", "सूची सहेजी")); }} data-testid="docs-save">{L("Save checklist", "सूची सहेजें")}</Btn>}>
      {docs.map((d, i) => (
        <Card key={d.id} className="space-y-2">
          <div className="flex gap-2">
            <Input aria-label="Document name" value={d.name} onChange={(e) => upd(i, { name: e.target.value })} placeholder={L("Document name", "दस्तावेज़ का नाम")} />
            <button aria-label="Remove document" onClick={() => setDocs(docs.filter((_, j) => j !== i))} className="p-2 text-danger"><Trash2 className="size-4" /></button>
          </div>
          <Input aria-label="Hindi name" value={d.nameHi ?? ""} onChange={(e) => upd(i, { nameHi: e.target.value })} placeholder={L("Hindi name", "हिंदी नाम")} />
          <Toggle label={d.required ? L("Required", "अनिवार्य") : L("Optional", "वैकल्पिक")} checked={d.required} onChange={(v) => upd(i, { required: v })} />
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">{L("Formats", "प्रारूप")}:</span>
            {FORMATS.map((f) => <label key={f} className="flex items-center gap-1 uppercase"><input type="checkbox" className="size-4 accent-[#0b2a5b]" checked={d.formats.includes(f)} onChange={(e) => upd(i, { formats: e.target.checked ? [...d.formats, f] : d.formats.filter((x) => x !== f) })} />{f}</label>)}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-blue">
            {d.sample ? <CheckCircle2 className="size-4 text-green" /> : <ImagePlus className="size-4" />}{d.sample ? L("Sample image added – replace", "नमूना छवि जोड़ी – बदलें") : L("Add sample image", "नमूना छवि जोड़ें")}
            <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const id = uid("sample"); await act.saveBlob(`${id}#0`, f); upd(i, { sample: id }); }} />
          </label>
        </Card>
      ))}
      <Btn variant="outline" block icon={Plus} onClick={() => setDocs([...docs, { id: uid("dq"), name: "", required: true, formats: ["jpg", "png", "pdf"] }])} data-testid="doc-add">{L("Add document", "दस्तावेज़ जोड़ें")}</Btn>
    </Screen>
  );
}

export default function DocsBuilder() {
  return <Staff p="settings" what="document checklists"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
