"use client";

import { Suspense, useState } from "react";
import { BadgeCheck, Pencil, Copy } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { Banner, Btn, Card, Field, Input, KV, Pill, Screen, Select, copyText, inr, toast } from "@/components/ui";

/** Screen 75 – Partner Bank / UPI */
function Inner() {
  const { db, p, act, L } = useAdminPartner();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState(p ? { ...p.bank, min: p.minSettlement == null ? "" : String(p.minSettlement / 100), pause: p.pauseWhenOverdue ? "1" : "0" } : null);
  if (!p || !f) return <PartnerNotFound />;
  const mask = (a: string) => (a.length > 4 ? `${"•".repeat(Math.max(0, a.length - 4))}${a.slice(-4)}` : a);
  const save = () => {
    if (f.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc)) return toast(L("Invalid IFSC", "अमान्य IFSC"), "error");
    if (f.upi && !/^[\w.-]+@[\w]+$/.test(f.upi)) return toast(L("Invalid UPI ID", "अमान्य UPI आईडी"), "error");
    act.updatePartner(p.id, (x) => { x.bank = { holder: f.holder, bankName: f.bankName, account: f.account, ifsc: f.ifsc, upi: f.upi, verified: false }; x.minSettlement = f.min === "" ? null : Math.round(Number(f.min) * 100); x.pauseWhenOverdue = f.pause === "1"; }, "Bank/UPI and payment settings updated");
    setEdit(false);
    toast(L("Saved – re-verify bank details", "सहेजा – बैंक विवरण फिर सत्यापित करें"));
  };
  return (
    <Screen title={L("Bank / UPI", "बैंक / UPI")} back={`/admin/partner/?id=${p.id}`} sub={p.centreName}>
      {!edit ? (
        <>
          <Card>
            <div className="mb-2 flex items-center justify-between"><span className="font-semibold">{L("Bank account", "बैंक खाता")}</span>{p.bank.verified ? <Pill tone="green"><BadgeCheck className="mr-1 inline size-3" />{L("Verified", "सत्यापित")}</Pill> : <Pill tone="orange">{L("Not verified", "असत्यापित")}</Pill>}</div>
            <KV k={L("Account holder", "खाताधारक")} v={p.bank.holder || "—"} />
            <KV k={L("Bank", "बैंक")} v={p.bank.bankName || "—"} />
            <KV k={L("Account no.", "खाता सं.")} v={<span className="font-mono">{mask(p.bank.account) || "—"}</span>} />
            <KV k="IFSC" v={<span className="font-mono">{p.bank.ifsc || "—"}</span>} />
            <KV k="UPI" v={<button onClick={() => copyText(p.bank.upi)} className="flex items-center gap-1 text-blue">{p.bank.upi || "—"}<Copy className="size-3" /></button>} />
          </Card>
          <Card>
            <div className="mb-1 font-semibold">{L("Payment information", "भुगतान जानकारी")}</div>
            <KV k={L("Minimum settlement", "न्यूनतम सेटलमेंट")} v={p.minSettlement == null ? `${L("Global default", "वैश्विक डिफ़ॉल्ट")} (${inr(db.settings.minimumSettlement)})` : inr(p.minSettlement)} />
            <KV k={L("Pause referrals when overdue", "बकाया पर रेफ़रल रोकें")} v={p.pauseWhenOverdue || db.settings.pauseReferralsWhenOverdue ? L("Yes", "हाँ") : L("No", "नहीं")} />
            <KV k={L("Payments received", "प्राप्त भुगतान")} v={db.payments.filter((x) => x.partnerId === p.id && x.status === "settled").length} />
          </Card>
          {!p.bank.verified ? <Btn block icon={BadgeCheck} onClick={() => { act.updatePartner(p.id, (x) => { x.bank.verified = true; }, "Bank details verified"); toast(L("Bank details verified", "बैंक विवरण सत्यापित")); }}>{L("Mark verified", "सत्यापित करें")}</Btn> : null}
          <Btn variant="outline" block icon={Pencil} onClick={() => setEdit(true)}>{L("Edit", "बदलें")}</Btn>
        </>
      ) : (
        <Card className="space-y-3">
          <Field label={L("Account holder", "खाताधारक")}><Input value={f.holder} onChange={(e) => setF({ ...f, holder: e.target.value })} /></Field>
          <Field label={L("Bank", "बैंक")}><Input value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })} /></Field>
          <Field label={L("Account no.", "खाता सं.")}><Input inputMode="numeric" value={f.account} onChange={(e) => setF({ ...f, account: e.target.value.replace(/\D/g, "") })} /></Field>
          <Field label="IFSC"><Input value={f.ifsc} onChange={(e) => setF({ ...f, ifsc: e.target.value.toUpperCase() })} /></Field>
          <Field label="UPI ID"><Input value={f.upi} onChange={(e) => setF({ ...f, upi: e.target.value })} /></Field>
          <Field label={L("Minimum settlement override (₹, blank = global)", "न्यूनतम सेटलमेंट (₹, खाली = वैश्विक)")}><Input inputMode="decimal" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/[^\d.]/g, "") })} /></Field>
          <Field label={L("Pause new referrals when overdue", "बकाया पर नए रेफ़रल रोकें")}><Select value={f.pause} onChange={(e) => setF({ ...f, pause: e.target.value })} options={[{ value: "0", label: L("No (use global setting)", "नहीं (वैश्विक सेटिंग)") }, { value: "1", label: L("Yes", "हाँ") }]} /></Field>
          <Banner tone="orange">{L("Changing bank details resets verification.", "बैंक विवरण बदलने पर सत्यापन रीसेट होगा।")}</Banner>
          <div className="grid grid-cols-2 gap-2"><Btn variant="outline" onClick={() => setEdit(false)}>{L("Cancel", "रद्द")}</Btn><Btn onClick={save}>{L("Save", "सहेजें")}</Btn></div>
        </Card>
      )}
    </Screen>
  );
}

export default function Bank() {
  return <Staff p="partners" what="partner bank details"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
