"use client";

import { Suspense, useState } from "react";
import { Camera, Smartphone } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminService, ServiceNotFound } from "@/components/admin-service";
import { Card, Chips, Field, Input, Screen, Select, inr } from "@/components/ui";

/** Screen 90 – Live Referral Form Preview (what partners see for each service) */
function Inner() {
  const { db, s, L } = useAdminService();
  const [svcId, setSvcId] = useState(s?.id ?? db.services[0]?.id);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [vals, setVals] = useState<Record<string, string>>({});
  const svc = db.services.find((x) => x.id === svcId);
  if (!svc) return <ServiceNotFound />;
  const T = (en: string, hi?: string) => (lang === "hi" && hi ? hi : en);
  return (
    <Screen title={L("Form Preview", "फ़ॉर्म पूर्वावलोकन")} back={`/admin/service/edit/?id=${svc.id}`}>
      <Select aria-label="Service" value={svcId} onChange={(e) => { setSvcId(e.target.value); setVals({}); }} options={db.services.map((x) => ({ value: x.id, label: x.nameEn }))} />
      <Chips value={lang} onChange={setLang} options={[{ value: "en", label: "English" }, { value: "hi", label: "हिंदी" }]} />
      <div className="rounded-[2rem] border-8 border-ink bg-canvas p-3 shadow-xl">
        <div className="mb-2 flex items-center justify-center gap-1 text-[10px] text-muted"><Smartphone className="size-3" />{L("Partner app preview", "पार्टनर ऐप पूर्वावलोकन")}</div>
        <div className="space-y-3">
          <Card className="p-3"><div className="font-semibold">{T(svc.nameEn, svc.nameHi)}</div><div className="text-xs text-muted">{T("Service fee", "सेवा शुल्क")} {inr(svc.serviceFee)} · {T("Govt", "सरकारी")} {inr(svc.govtFee)} · {svc.turnaround}</div></Card>
          <Card className="space-y-3 p-3">
            <div className="text-sm font-semibold">{T("Service information", "सेवा जानकारी")}</div>
            {svc.fields.filter((f) => f.enabled).map((f) => (
              <Field key={f.id} label={f.label} required={f.required}>
                <Input value={vals[f.id] ?? ""} onChange={(e) => setVals({ ...vals, [f.id]: f.kind === "vehicle_no" || f.kind === "chassis_no" ? e.target.value.toUpperCase() : e.target.value })} inputMode={f.kind === "number" ? "numeric" : undefined} placeholder={f.kind === "vehicle_no" ? "RJ14 AB 1234" : f.kind === "chassis_no" ? "MA1AB2CD3EF456789" : ""} />
              </Field>
            ))}
          </Card>
          <Card className="space-y-2 p-3">
            <div className="text-sm font-semibold">{T("Documents", "दस्तावेज़")}</div>
            {svc.docs.map((d) => (
              <div key={d.id} className="flex items-center gap-2 rounded-xl border border-dashed border-blue/30 p-2 text-sm">
                <Camera className="size-4 text-blue" /><span className="flex-1">{T(d.name, d.nameHi)}</span>
                <span className={`text-xs ${d.required ? "text-danger" : "text-muted"}`}>{d.required ? T("Mandatory", "अनिवार्य") : T("Optional", "वैकल्पिक")}</span>
              </div>
            ))}
            <div className="text-[11px] text-muted">{T("Accepted", "स्वीकार्य")}: {[...new Set(svc.docs.flatMap((d) => d.formats))].join(", ").toUpperCase()}</div>
          </Card>
        </div>
      </div>
    </Screen>
  );
}

export default function Preview() {
  return <Staff p="settings" what="form preview"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
