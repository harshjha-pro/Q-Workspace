"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { ListOrdered, Bell, FileCheck, TextCursorInput, Eye, ChevronRight } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminService } from "@/components/admin-service";
import { Banner, Btn, Card, Field, Input, Screen, Select, Toggle, inr, toast } from "@/components/ui";
import { uid } from "@/lib/store";
import { commissionOn } from "@/lib/commission";
import type { Service } from "@/lib/store/types";

/** Screen 81 – Add / Edit Service */
function Inner() {
  const { db, s, act, L } = useAdminService();
  const router = useRouter();
  const isNew = !s;
  const [f, setF] = useState(() => ({
    nameEn: s?.nameEn ?? "", nameHi: s?.nameHi ?? "", category: s?.category ?? ("RC" as Service["category"]),
    fee: s ? String(s.serviceFee / 100) : "", govt: s ? String(s.govtFee / 100) : "", turnaround: s?.turnaround ?? "3–5 days", days: String(s?.turnaroundDays ?? 5),
    rate: s?.defaultRate == null ? "" : String(s.defaultRate), active: s?.active ?? true,
  }));
  const [err, setErr] = useState<string | null>(null);
  const fee = Math.round(Number(f.fee || 0) * 100);
  const rate = f.rate === "" ? db.settings.defaultCommissionRate : Number(f.rate);
  const save = () => {
    if (f.nameEn.trim().length < 3) return setErr(L("Enter the service name", "सेवा का नाम दर्ज करें"));
    if (!(Number(f.fee) > 0)) return setErr(L("Service fee must be more than 0", "सेवा शुल्क 0 से अधिक होना चाहिए"));
    if (Number(f.govt) < 0 || f.govt === "") return setErr(L("Enter government fee (0 if none)", "सरकारी शुल्क दर्ज करें (न हो तो 0)"));
    if (f.rate !== "" && (Number(f.rate) < 0 || Number(f.rate) > 100)) return setErr(L("Rate must be 0–100%", "दर 0–100% होनी चाहिए"));
    const base: Service = s ?? {
      id: uid("svc"), nameEn: "", nameHi: "", category: "RC", serviceFee: 0, govtFee: 0, turnaround: "", turnaroundDays: 5, defaultRate: null, active: true,
      stages: [
        { id: uid("st"), name: "Received", customerLabel: "Received", notifyPartner: true, notifyCustomer: true },
        { id: uid("st"), name: "Documents Verified", customerLabel: "Documents Verified", notifyPartner: true, notifyCustomer: true },
        { id: uid("st"), name: "Submitted to RTO", customerLabel: "Submitted to RTO", notifyPartner: true, notifyCustomer: true },
        { id: uid("st"), name: "Completed", customerLabel: "Completed", notifyPartner: true, notifyCustomer: true },
      ],
      docs: [{ id: uid("dq"), name: "Aadhaar Card", nameHi: "आधार कार्ड", required: true, formats: ["jpg", "png", "pdf"] }],
      fields: [{ id: uid("fl"), key: "vehicle_no", label: "Vehicle number", kind: "vehicle_no", required: true, enabled: true }],
    };
    act.saveService({ ...base, nameEn: f.nameEn.trim(), nameHi: f.nameHi.trim() || f.nameEn.trim(), category: f.category, serviceFee: fee, govtFee: Math.round(Number(f.govt) * 100), turnaround: f.turnaround, turnaroundDays: Math.max(1, Number(f.days) || 1), defaultRate: f.rate === "" ? null : Number(f.rate), active: f.active });
    toast(isNew ? L("Service added", "सेवा जोड़ी") : L("Service saved", "सेवा सहेजी"));
    router.replace(isNew ? "/admin/services/" : `/admin/service/edit/?id=${base.id}`);
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setErr(null); setF({ ...f, [k]: e.target.value }); };
  return (
    <Screen title={isNew ? L("Add Service", "सेवा जोड़ें") : L("Edit Service", "सेवा बदलें")} back="/admin/services/" footer={<Btn block onClick={save} data-testid="svc-save">{L("Save service", "सेवा सहेजें")}</Btn>}>
      <Card className="space-y-3">
        <Field label={L("Service name (English)", "सेवा का नाम (अंग्रेज़ी)")} required><Input value={f.nameEn} onChange={set("nameEn")} data-testid="svc-name" /></Field>
        <Field label={L("Service name (Hindi)", "सेवा का नाम (हिंदी)")}><Input value={f.nameHi} onChange={set("nameHi")} /></Field>
        <Field label={L("Category", "श्रेणी")}><Select value={f.category} onChange={set("category")} options={[{ value: "RC", label: "RC (Registration)" }, { value: "DL", label: "DL (Driving Licence)" }, { value: "Other", label: "Other" }]} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={L("Service fee (₹)", "सेवा शुल्क (₹)")} required><Input inputMode="decimal" value={f.fee} onChange={set("fee")} data-testid="svc-fee" /></Field>
          <Field label={L("Government fee (₹)", "सरकारी शुल्क (₹)")} required><Input inputMode="decimal" value={f.govt} onChange={set("govt")} data-testid="svc-govt" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label={L("Turnaround (shown)", "समय (दिखेगा)")}><Input value={f.turnaround} onChange={set("turnaround")} /></Field>
          <Field label={L("Expected days", "अपेक्षित दिन")}><Input inputMode="numeric" value={f.days} onChange={set("days")} /></Field>
        </div>
        <Field label={L("Service default commission % (blank = global)", "सेवा डिफ़ॉल्ट कमीशन % (खाली = वैश्विक)")} hint={`${L("Global default", "वैश्विक डिफ़ॉल्ट")}: ${db.settings.defaultCommissionRate}%`}><Input inputMode="decimal" value={f.rate} onChange={set("rate")} /></Field>
        <Toggle label={L("Active (visible to partners)", "सक्रिय (पार्टनर को दिखे)")} checked={f.active} onChange={(v) => setF({ ...f, active: v })} />
      </Card>
      {fee > 0 ? <Banner tone="blue">{L("Customer pays", "ग्राहक देगा")} {inr(fee + Math.round(Number(f.govt || 0) * 100))}. {L("Commission at", "कमीशन")} {rate}% = <b>{inr(commissionOn(fee, rate))}</b> ({L("service fee only", "केवल सेवा शुल्क")})</Banner> : null}
      {err ? <Banner tone="red">{err}</Banner> : null}
      {s ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {[
            { href: `/admin/service/stages/?id=${s.id}`, icon: ListOrdered, t: L("Stages", "चरण"), sub: `${s.stages.length}` },
            { href: `/admin/service/notify/?id=${s.id}`, icon: Bell, t: L("Stage notifications", "चरण सूचनाएँ"), sub: "" },
            { href: `/admin/service/docs/?id=${s.id}`, icon: FileCheck, t: L("Document checklist", "दस्तावेज़ सूची"), sub: `${s.docs.length}` },
            { href: `/admin/service/fields/?id=${s.id}`, icon: TextCursorInput, t: L("Information fields", "जानकारी फ़ील्ड"), sub: `${s.fields.filter((x) => x.enabled).length}` },
            { href: `/admin/service/preview/?id=${s.id}`, icon: Eye, t: L("Preview partner form", "पार्टनर फ़ॉर्म पूर्वावलोकन"), sub: "" },
          ].map((x) => <Link key={x.href} href={x.href} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-canvas"><x.icon className="size-4 text-blue" /><span className="flex-1">{x.t}</span><span className="text-muted">{x.sub}</span><ChevronRight className="size-4 text-muted" /></Link>)}
        </div>
      ) : <p className="text-center text-xs text-muted">{L("Default stages, documents and fields are created; you can customise them after saving.", "डिफ़ॉल्ट चरण, दस्तावेज़ और फ़ील्ड बनेंगे; सहेजने के बाद बदल सकते हैं।")}</p>}
    </Screen>
  );
}

export default function EditService() {
  return <Staff p="settings" what="services"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
