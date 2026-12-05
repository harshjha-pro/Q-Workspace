"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePartner, serviceIcon } from "@/components/partner";
import { Btn, Card, Field, Input, IconTile } from "@/components/ui";
import { useDraft, WizardScreen, stepUrl } from "@/components/wizard";
import { normaliseVehicleNo } from "@/lib/referral";

/** Screen 16 – Service Information Form (dynamic fields per service) */
export default function ServiceInfo() {
  const { db, L } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  const [err, setErr] = useState<Record<string, string>>({});
  if (!draft) return <WizardScreen title="" step={2} draft={draft}>{null}</WizardScreen>;
  const services = draft.serviceIds.map((s) => db.services.find((x) => x.id === s)!).filter(Boolean);
  const value = (sid: string, key: string) => draft.info[sid]?.[key] ?? (key === "vehicle_no" ? normaliseVehicleNo(draft.vehicleNo) : "");
  const next = () => {
    const e: Record<string, string> = {};
    for (const s of services)
      for (const f of s.fields.filter((f) => f.enabled)) {
        const v = value(s.id, f.key).trim();
        if (f.required && !v) e[`${s.id}.${f.key}`] = L("Required", "आवश्यक");
        else if (v && f.kind === "number" && !/^\d+$/.test(v)) e[`${s.id}.${f.key}`] = L("Numbers only", "केवल अंक");
        else if (v && f.kind === "number" && f.key === "mfg_year" && (+v < 1980 || +v > new Date().getFullYear())) e[`${s.id}.${f.key}`] = L("Enter a valid year", "मान्य वर्ष दर्ज करें");
        else if (v && f.kind === "chassis_no" && !/^[A-Z0-9]{5,17}$/i.test(v)) e[`${s.id}.${f.key}`] = L("5–17 letters/numbers", "5–17 अक्षर/अंक");
        else if (v && f.kind === "vehicle_no" && !/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(normaliseVehicleNo(v))) e[`${s.id}.${f.key}`] = L("Invalid vehicle number", "अमान्य वाहन नंबर");
      }
    setErr(e);
    if (Object.keys(e).length) return;
    update((d) => {
      for (const s of services) {
        d.info[s.id] ??= {};
        for (const f of s.fields.filter((f) => f.enabled)) d.info[s.id][f.key] = value(s.id, f.key).trim().toUpperCase();
      }
    });
    router.push(stepUrl("documents", id));
  };
  return (
    <WizardScreen title={L("Service Information", "सेवा जानकारी")} step={2} draft={draft} footer={<Btn block onClick={next} data-testid="details-continue">{L("Upload Documents", "दस्तावेज़ अपलोड करें")} →</Btn>}>
      {services.map((s) => (
        <Card key={s.id} className="space-y-3">
          <div className="flex items-center gap-2"><IconTile icon={serviceIcon(s.category)} size="sm" /><b>{L(s.nameEn, s.nameHi)}</b></div>
          {s.fields.filter((f) => f.enabled).length === 0 ? <p className="text-sm text-muted">{L("No extra information needed.", "कोई अतिरिक्त जानकारी नहीं चाहिए।")}</p> : null}
          {s.fields.filter((f) => f.enabled).map((f) => (
            <Field key={f.id} label={f.label} required={f.required} error={err[`${s.id}.${f.key}`]}>
              <Input value={value(s.id, f.key)} inputMode={f.kind === "number" ? "numeric" : "text"} autoCapitalize="characters"
                onChange={(e) => update((d) => { d.info[s.id] ??= {}; d.info[s.id][f.key] = e.target.value; })} data-testid={`field-${s.id}-${f.key}`} />
            </Field>
          ))}
        </Card>
      ))}
    </WizardScreen>
  );
}
