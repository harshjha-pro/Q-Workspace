"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdmin, Staff } from "@/components/admin";
import { useFilters, setFilters, type AFilters } from "@/components/analytics";
import { Btn, Card, Chips, Field, Input, Screen, Select } from "@/components/ui";

/** Screen 110 – Analytics Filters (partner, service, staff, status, date range) */
export default function Filters() {
  const { db, L, staff } = useAdmin();
  const cur = useFilters();
  const router = useRouter();
  const [f, setF] = useState<AFilters>(cur);
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Analytics Filters", "विश्लेषण फ़िल्टर")} back footer={<div className="grid grid-cols-2 gap-2"><Btn variant="outline" onClick={() => setF({ range: "90" })}>{L("Reset", "रीसेट")}</Btn><Btn onClick={() => { setFilters(f); router.back(); }} data-testid="apply-filters">{L("Apply", "लागू करें")}</Btn></div>}>
        <Card className="space-y-3">
          <div className="text-sm font-semibold">{L("Date range", "तिथि सीमा")}</div>
          <Chips value={f.range} onChange={(v) => setF({ ...f, range: v })} options={[{ value: "30", label: "30d" }, { value: "90", label: "90d" }, { value: "180", label: "6m" }, { value: "365", label: "1y" }, { value: "custom", label: L("Custom", "कस्टम") }]} />
          {f.range === "custom" ? <div className="grid grid-cols-2 gap-2"><Field label={L("From", "से")}><Input type="date" value={f.from ?? ""} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field><Field label={L("To", "तक")}><Input type="date" value={f.to ?? ""} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field></div> : null}
        </Card>
        <Card className="space-y-3">
          <Field label={L("Partner", "पार्टनर")}><Select value={f.partnerId ?? ""} onChange={(e) => setF({ ...f, partnerId: e.target.value || undefined })} options={[{ value: "", label: L("All partners", "सभी पार्टनर") }, ...db.partners.map((p) => ({ value: p.id, label: p.centreName }))]} data-testid="f-partner" /></Field>
          <Field label={L("Service", "सेवा")}><Select value={f.serviceId ?? ""} onChange={(e) => setF({ ...f, serviceId: e.target.value || undefined })} options={[{ value: "", label: L("All services", "सभी सेवाएँ") }, ...db.services.map((s) => ({ value: s.id, label: s.nameEn }))]} /></Field>
          <Field label={L("Staff", "स्टाफ़")}><Select value={f.staffId ?? ""} onChange={(e) => setF({ ...f, staffId: e.target.value || undefined })} options={[{ value: "", label: L("All staff", "सभी स्टाफ़") }, ...staff.map((u) => ({ value: u.id, label: u.name }))]} /></Field>
          <Field label={L("Status", "स्थिति")}><Select value={f.status ?? ""} onChange={(e) => setF({ ...f, status: e.target.value as AFilters["status"] })} options={[{ value: "", label: L("All statuses", "सभी स्थितियाँ") }, { value: "in_progress", label: L("In progress", "प्रगति में") }, { value: "needs_action", label: L("Needs action", "कार्रवाई ज़रूरी") }, { value: "completed", label: L("Completed", "पूर्ण") }, { value: "rejected", label: L("Rejected", "अस्वीकृत") }]} /></Field>
        </Card>
      </Screen>
    </Staff>
  );
}
