"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Upload, Check } from "lucide-react";
import { Banner, Btn, Card, Field, Input, KV, Stepper, toast } from "@/components/ui";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";

const KYC = [
  { key: "aadhaar", en: "Aadhaar Card", hi: "आधार कार्ड" },
  { key: "shop", en: "Shop Licence", hi: "दुकान लाइसेंस" },
  { key: "pan", en: "PAN Card", hi: "पैन कार्ड" },
  { key: "address", en: "Address Proof", hi: "पता प्रमाण" },
];

/** Screen 5 – Partner Onboarding (4 steps) */
export default function Onboarding() {
  const L = useL();
  const router = useRouter();
  const { me, partner, act } = useStore();
  const [step, setStep] = useState(0);
  const [mobile, setMobile] = useState("");
  const [f, setF] = useState({ centreName: "", address: "", city: "Jaipur", ownerName: "", email: "", upi: "", bankName: "", account: "", ifsc: "", holder: "", kyc: [] as string[] });
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (me && partner) {
      setMobile(me.mobile);
      setF({ centreName: partner.centreName, address: partner.address, city: partner.city, ownerName: partner.ownerName, email: me.email ?? "", upi: partner.bank.upi, bankName: partner.bank.bankName, account: partner.bank.account, ifsc: partner.bank.ifsc, holder: partner.bank.holder, kyc: partner.kyc.filter((k) => k.status !== "pending").map((k) => k.key) });
    } else {
      const m = sessionStorage.getItem("emr.otp.mobile");
      if (!m) router.replace("/login/");
      else setMobile(m);
    }
  }, [me, partner, router]);

  const set = (k: keyof typeof f, v: string) => { setErr(null); setF((x) => ({ ...x, [k]: v })); };
  const validate = (): string | null => {
    if (step === 0) {
      if (f.centreName.trim().length < 3) return L("Enter centre name", "केंद्र का नाम दर्ज करें");
      if (f.address.trim().length < 5) return L("Enter centre address", "केंद्र का पता दर्ज करें");
      if (!f.city.trim()) return L("Enter city", "शहर दर्ज करें");
    }
    if (step === 1) {
      if (f.ownerName.trim().length < 3) return L("Enter owner name", "मालिक का नाम दर्ज करें");
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) return L("Enter a valid email", "मान्य ईमेल दर्ज करें");
      if (!f.kyc.includes("aadhaar")) return L("Aadhaar card is required", "आधार कार्ड आवश्यक है");
    }
    if (step === 2) {
      if (!f.upi && !f.account) return L("Enter UPI ID or bank account", "UPI आईडी या बैंक खाता दर्ज करें");
      if (f.upi && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(f.upi)) return L("Enter a valid UPI ID (e.g. name@okhdfcbank)", "मान्य UPI आईडी दर्ज करें");
      if (f.account && !/^\d{9,18}$/.test(f.account)) return L("Account number must be 9–18 digits", "खाता संख्या 9–18 अंकों की होनी चाहिए");
      if (f.account && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc.toUpperCase())) return L("Enter a valid IFSC code", "मान्य IFSC कोड दर्ज करें");
    }
    return null;
  };
  const next = () => {
    const e = validate();
    if (e) return setErr(e);
    if (step < 3) return setStep(step + 1);
    act.submitOnboarding(mobile, { ...f, ifsc: f.ifsc.toUpperCase(), holder: f.holder || f.ownerName });
    toast(L("Submitted for review", "समीक्षा के लिए जमा किया गया"));
    router.replace("/onboarding/status/");
  };

  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-5 pb-10 pt-4">
      <button aria-label="Back" onClick={() => (step ? setStep(step - 1) : router.back())} className="-ml-2 rounded-full p-2 hover:bg-canvas"><ArrowLeft className="size-5" /></button>
      <div className="mt-2"><Stepper steps={[L("Centre", "केंद्र"), L("Owner", "मालिक"), L("Bank/UPI", "बैंक/UPI"), L("Review", "समीक्षा")]} current={step} /></div>
      <h1 className="mt-6 text-xl font-bold">{[L("Partner Details", "पार्टनर विवरण"), L("Owner Details", "मालिक विवरण"), L("Bank / UPI Details", "बैंक / UPI विवरण"), L("Review & Submit", "समीक्षा करें और जमा करें")][step]}</h1>
      <p className="text-sm text-muted">{[L("Let's set up your centre", "आइए आपका केंद्र सेट करें"), L("Who runs this centre?", "यह केंद्र कौन चलाता है?"), L("For commission and settlement payments", "कमीशन और सेटलमेंट भुगतान के लिए"), L("Check everything before submitting", "जमा करने से पहले सब जाँच लें")][step]}</p>
      {partner?.status === "needs_info" && step === 0 ? <div className="mt-3"><Banner tone="orange">{L("Admin requested:", "एडमिन ने माँगा:")} {partner.statusReason}</Banner></div> : null}
      <div className="mt-5 space-y-4">
        {step === 0 && (
          <>
            <Field label={L("Centre Name", "केंद्र का नाम")} required><Input value={f.centreName} onChange={(e) => set("centreName", e.target.value)} placeholder="Shree eMitra Kendra" /></Field>
            <Field label={L("Centre Address", "केंद्र का पता")} required><Input value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Main Road" /></Field>
            <Field label={L("City / District", "शहर / ज़िला")} required><Input value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label={L("Registered mobile", "पंजीकृत मोबाइल")}><Input value={`+91 ${mobile}`} disabled /></Field>
          </>
        )}
        {step === 1 && (
          <>
            <Field label={L("Owner Name", "मालिक का नाम")} required><Input value={f.ownerName} onChange={(e) => set("ownerName", e.target.value)} placeholder="Ramesh Kumar" /></Field>
            <Field label={L("Email (optional)", "ईमेल (वैकल्पिक)")}><Input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
            <div>
              <div className="mb-2 text-sm font-medium">{L("KYC Documents", "केवाईसी दस्तावेज़")}</div>
              <div className="space-y-2">
                {KYC.map((k) => {
                  const has = f.kyc.includes(k.key);
                  return (
                    <label key={k.key} className="card flex cursor-pointer items-center gap-3 p-3">
                      <span className={`flex size-8 items-center justify-center rounded-lg ${has ? "bg-green text-white" : "bg-sky text-blue"}`}>{has ? <Check className="size-4" /> : <Upload className="size-4" />}</span>
                      <span className="flex-1 text-sm font-medium">{L(k.en, k.hi)}{k.key === "aadhaar" ? <span className="text-danger"> *</span> : null}</span>
                      <span className="text-xs text-blue">{has ? L("Uploaded", "अपलोड हुआ") : L("Upload", "अपलोड")}</span>
                      <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => e.target.files?.length && setF((x) => ({ ...x, kyc: [...new Set([...x.kyc, k.key])] }))} />
                    </label>
                  );
                })}
              </div>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <Field label={L("UPI ID", "UPI आईडी")} hint="name@okhdfcbank"><Input value={f.upi} onChange={(e) => set("upi", e.target.value.trim())} placeholder="name@bank" /></Field>
            <Field label={L("Bank Name", "बैंक का नाम")}><Input value={f.bankName} onChange={(e) => set("bankName", e.target.value)} placeholder="HDFC Bank" /></Field>
            <Field label={L("Account Number", "खाता संख्या")}><Input inputMode="numeric" value={f.account} onChange={(e) => set("account", e.target.value.replace(/\D/g, ""))} /></Field>
            <Field label="IFSC"><Input value={f.ifsc} onChange={(e) => set("ifsc", e.target.value.toUpperCase())} placeholder="HDFC0001234" /></Field>
            <Field label={L("Account Holder Name", "खाताधारक का नाम")}><Input value={f.holder} onChange={(e) => set("holder", e.target.value)} placeholder={f.ownerName} /></Field>
          </>
        )}
        {step === 3 && (
          <Card>
            <KV k={L("Centre", "केंद्र")} v={f.centreName} />
            <KV k={L("Address", "पता")} v={`${f.address}, ${f.city}`} />
            <KV k={L("Owner", "मालिक")} v={f.ownerName} />
            <KV k={L("Mobile", "मोबाइल")} v={`+91 ${mobile}`} />
            <KV k="KYC" v={`${f.kyc.length} / 4 ${L("uploaded", "अपलोड")}`} />
            <KV k="UPI" v={f.upi || "—"} />
            <KV k={L("Bank", "बैंक")} v={f.account ? `${f.bankName} ••••${f.account.slice(-4)}` : "—"} />
          </Card>
        )}
      </div>
      {err ? <p className="mt-3 text-sm text-danger" role="alert">{err}</p> : null}
      <Btn variant="dark" block className="mt-6" onClick={next}>
        {step < 3 ? <>{L("Next", "आगे")} <ArrowRight className="size-4" /></> : L("Submit for Approval", "स्वीकृति के लिए जमा करें")}
      </Btn>
    </main>
  );
}
