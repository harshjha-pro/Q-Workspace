"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdmin, Staff } from "@/components/admin";
import { Btn, Card, Field, Input, Screen, SectionTitle, toast } from "@/components/ui";

const KYC = [{ key: "aadhaar", name: "Aadhaar Card" }, { key: "shop", name: "Shop Licence" }, { key: "pan", name: "PAN Card" }, { key: "address", name: "Address Proof" }];

/** Screen 71 – Add New Partner */
export default function NewPartner() {
  const { act, L } = useAdmin();
  const router = useRouter();
  const [f, setF] = useState({ centreName: "", ownerName: "", mobile: "", address: "", city: "Jaipur", bankName: "", account: "", ifsc: "", upi: "" });
  const [kyc, setKyc] = useState<string[]>([]);
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setErr({}); setF({ ...f, [k]: k === "mobile" ? e.target.value.replace(/\D/g, "") : k === "ifsc" ? e.target.value.toUpperCase() : e.target.value }); };
  const save = (draft: boolean) => {
    const e: Record<string, string> = {};
    if (f.centreName.trim().length < 3) e.centreName = L("Enter centre name", "केंद्र का नाम दर्ज करें");
    if (f.ownerName.trim().length < 2) e.ownerName = L("Enter owner name", "मालिक का नाम दर्ज करें");
    if (!/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = L("Enter a valid 10-digit mobile", "मान्य 10 अंकों का मोबाइल दर्ज करें");
    if (!draft && f.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc)) e.ifsc = L("Invalid IFSC", "अमान्य IFSC");
    if (!draft && f.upi && !/^[\w.-]+@[\w]+$/.test(f.upi)) e.upi = L("Invalid UPI ID", "अमान्य UPI आईडी");
    if (Object.keys(e).length) return setErr(e);
    try {
      const id = act.addPartner({ ...f, centreName: f.centreName.trim(), ownerName: f.ownerName.trim(), kyc }, draft);
      toast(draft ? L("Saved as draft", "ड्राफ़्ट सहेजा") : L("Partner added – invite sent by SMS", "पार्टनर जोड़ा – SMS से निमंत्रण भेजा"));
      router.replace(`/admin/partner/?id=${id}`);
    } catch (x) {
      setErr({ mobile: x instanceof Error ? x.message : "Error" });
    }
  };
  return (
    <Staff p="partners" what="adding partners">
      <Screen title={L("Add New Partner", "नया पार्टनर जोड़ें")} back="/admin/partners/" footer={<div className="grid grid-cols-2 gap-2"><Btn variant="outline" onClick={() => save(true)}>{L("Save draft", "ड्राफ़्ट सहेजें")}</Btn><Btn onClick={() => save(false)} data-testid="add-partner">{L("Add partner", "पार्टनर जोड़ें")}</Btn></div>}>
        <Card className="space-y-3">
          <SectionTitle>{L("Centre details", "केंद्र विवरण")}</SectionTitle>
          <Field label={L("eMitra centre name", "ई-मित्र केंद्र का नाम")} required error={err.centreName}><Input value={f.centreName} onChange={set("centreName")} data-testid="np-centre" /></Field>
          <Field label={L("Address", "पता")}><Input value={f.address} onChange={set("address")} /></Field>
          <Field label={L("City", "शहर")}><Input value={f.city} onChange={set("city")} /></Field>
        </Card>
        <Card className="space-y-3">
          <SectionTitle>{L("Owner", "मालिक")}</SectionTitle>
          <Field label={L("Owner name", "मालिक का नाम")} required error={err.ownerName}><Input value={f.ownerName} onChange={set("ownerName")} data-testid="np-owner" /></Field>
          <Field label={L("Owner mobile (login)", "मालिक मोबाइल (लॉगिन)")} required error={err.mobile} hint={L("The partner logs in with this number", "पार्टनर इसी नंबर से लॉगिन करेगा")}><Input inputMode="numeric" maxLength={10} value={f.mobile} onChange={set("mobile")} data-testid="np-mobile" /></Field>
        </Card>
        <Card className="space-y-3">
          <SectionTitle>{L("Onboarding information (optional)", "ऑनबोर्डिंग जानकारी (वैकल्पिक)")}</SectionTitle>
          <Field label="UPI ID" error={err.upi}><Input value={f.upi} onChange={set("upi")} placeholder="name@okhdfcbank" /></Field>
          <Field label={L("Bank name", "बैंक")}><Input value={f.bankName} onChange={set("bankName")} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={L("Account no.", "खाता सं.")}><Input inputMode="numeric" value={f.account} onChange={set("account")} /></Field>
            <Field label="IFSC" error={err.ifsc}><Input value={f.ifsc} onChange={set("ifsc")} /></Field>
          </div>
          <div className="text-sm font-medium">{L("KYC documents received", "प्राप्त KYC दस्तावेज़")}</div>
          {KYC.map((k) => <label key={k.key} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[#0b2a5b]" checked={kyc.includes(k.key)} onChange={(e) => setKyc(e.target.checked ? [...kyc, k.key] : kyc.filter((x) => x !== k.key))} />{k.name}</label>)}
        </Card>
      </Screen>
    </Staff>
  );
}
