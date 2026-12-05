"use client";

import Link from "next/link";
import { useState } from "react";
import { Percent, Wallet, FileLock2, ChevronRight, Phone, QrCode } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Btn, Card, Field, Input, Screen, SectionTitle, inr, toast } from "@/components/ui";

/** Screen 122 – Global Settings (commission defaults, settlement rules, document access rules) */
export default function GlobalSettings() {
  const { db, act, L } = useAdmin();
  const st = db.settings;
  const [f, setF] = useState({ upi: st.adminUpi, payee: st.adminPayee, bank: st.adminBank.name, account: st.adminBank.account, ifsc: st.adminBank.ifsc, holder: st.adminBank.holder, phone: st.supportPhone, wa: st.supportWhatsapp });
  const dirty = f.upi !== st.adminUpi || f.payee !== st.adminPayee || f.bank !== st.adminBank.name || f.account !== st.adminBank.account || f.ifsc !== st.adminBank.ifsc || f.holder !== st.adminBank.holder || f.phone !== st.supportPhone || f.wa !== st.supportWhatsapp;
  const save = () => {
    if (!/^[\w.-]+@[\w]+$/.test(f.upi)) return toast(L("Invalid UPI ID", "अमान्य UPI आईडी"), "error");
    act.updateSettings({ adminUpi: f.upi, adminPayee: f.payee, adminBank: { name: f.bank, account: f.account, ifsc: f.ifsc, holder: f.holder }, supportPhone: f.phone, supportWhatsapp: f.wa }, "Payment collection and support contact updated");
    toast(L("Settings saved", "सेटिंग सहेजी"));
  };
  const Rule = ({ href, icon: Icon, t, v }: { href: string; icon: typeof Percent; t: string; v: string }) => <Link href={href} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-canvas"><Icon className="size-4 text-blue" /><span className="flex-1">{t}</span><b>{v}</b><ChevronRight className="size-4 text-muted" /></Link>;
  return (
    <Staff p="settings" what="global settings">
      <Screen title={L("Global Settings", "वैश्विक सेटिंग")} back="/admin/more/" footer={dirty ? <Btn block onClick={save} data-testid="gs-save">{L("Save changes", "बदलाव सहेजें")}</Btn> : undefined}>
        <SectionTitle>{L("Business rules", "व्यवसाय नियम")}</SectionTitle>
        <div className="card divide-y divide-line overflow-hidden p-0">
          <Rule href="/admin/commission/" icon={Percent} t={L("Default commission (service fee only)", "डिफ़ॉल्ट कमीशन (केवल सेवा शुल्क)")} v={`${st.defaultCommissionRate}%`} />
          <Rule href="/admin/settlements/settings/" icon={Wallet} t={L("Settlement cycle", "सेटलमेंट चक्र")} v={L("Mon–Sun", "सोम–रवि")} />
          <Rule href="/admin/settlements/settings/" icon={Wallet} t={L("Minimum settlement", "न्यूनतम सेटलमेंट")} v={inr(st.minimumSettlement)} />
          <Rule href="/admin/settlements/settings/" icon={Wallet} t={L("Overdue grace period", "बकाया छूट अवधि")} v={`${st.overdueGraceDays} ${L("days", "दिन")}`} />
          <Rule href="/admin/archive/retention/" icon={FileLock2} t={L("Partner document access", "पार्टनर दस्तावेज़ पहुँच")} v={`${st.partnerDocAccessDays} ${L("days", "दिन")}`} />
          <Rule href="/admin/archive/retention/" icon={FileLock2} t={L("Archive retention", "आर्काइव अवधि")} v={st.archiveRetentionDays == null ? L("Until deleted", "हटाने तक") : `${st.archiveRetentionDays}d`} />
        </div>
        <SectionTitle>{L("Payment collection (shown to partners)", "भुगतान संग्रह (पार्टनर को दिखेगा)")}</SectionTitle>
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold"><QrCode className="size-4" />UPI</div>
          <Field label="UPI ID"><Input value={f.upi} onChange={(e) => setF({ ...f, upi: e.target.value })} data-testid="gs-upi" /></Field>
          <Field label={L("Payee name", "प्राप्तकर्ता नाम")}><Input value={f.payee} onChange={(e) => setF({ ...f, payee: e.target.value })} /></Field>
          <Field label={L("Bank", "बैंक")}><Input value={f.bank} onChange={(e) => setF({ ...f, bank: e.target.value })} /></Field>
          <Field label={L("Account holder", "खाताधारक")}><Input value={f.holder} onChange={(e) => setF({ ...f, holder: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={L("Account no.", "खाता सं.")}><Input value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })} /></Field>
            <Field label="IFSC"><Input value={f.ifsc} onChange={(e) => setF({ ...f, ifsc: e.target.value.toUpperCase() })} /></Field>
          </div>
        </Card>
        <SectionTitle>{L("Support contact", "सहायता संपर्क")}</SectionTitle>
        <Card className="space-y-3">
          <Field label={<span className="flex items-center gap-1"><Phone className="size-3" />{L("Phone", "फ़ोन")}</span>}><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} /></Field>
          <Field label="WhatsApp"><Input value={f.wa} onChange={(e) => setF({ ...f, wa: e.target.value.replace(/\D/g, "") })} /></Field>
        </Card>
        <p className="text-center text-xs text-muted">{L("Every change is recorded in the audit log.", "हर बदलाव ऑडिट लॉग में दर्ज होता है।")}</p>
      </Screen>
    </Staff>
  );
}
