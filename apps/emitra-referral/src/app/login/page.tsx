"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { Btn, Input } from "@/components/ui";
import { useL } from "@/lib/i18n/LanguageProvider";
import { DEMO_ACCOUNTS } from "@/lib/store/seed";

/** Screen 2 – Mobile Number Login */
export default function Login() {
  const L = useL();
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const submit = (m = mobile) => {
    if (!/^[6-9]\d{9}$/.test(m)) return setErr(L("Enter a valid 10-digit mobile number", "मान्य 10 अंकों का मोबाइल नंबर दर्ज करें"));
    sessionStorage.setItem("emr.otp.mobile", m);
    sessionStorage.setItem("emr.otp.sentAt", String(Date.now()));
    router.push("/login/otp/");
  };
  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-6 pt-4">
      <button aria-label="Back" onClick={() => router.push("/welcome/")} className="-ml-2 rounded-full p-2 text-ink hover:bg-canvas">
        <ArrowLeft className="size-5" />
      </button>
      <div className="mt-4 text-center">
        <div className="text-3xl font-extrabold text-navy">eMitra</div>
        <div className="text-xs font-semibold text-navy">Referral Workspace</div>
      </div>
      <h1 className="mt-8 text-center text-xl font-bold">{L("Login with Mobile Number", "मोबाइल नंबर से लॉगिन करें")}</h1>
      <p className="mt-2 text-center text-sm text-muted">{L("Enter your registered mobile number", "अपना पंजीकृत मोबाइल नंबर दर्ज करें")}</p>
      <form className="mt-8" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="flex gap-2">
          <select aria-label="Country code" className="rounded-xl border border-line bg-white px-3 text-[15px] font-semibold" defaultValue="+91">
            <option value="+91">+91</option>
          </select>
          <Input inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder={L("Mobile Number", "मोबाइल नंबर")} aria-label="Mobile number" value={mobile}
            onChange={(e) => { setErr(null); setMobile(e.target.value.replace(/\D/g, "").slice(0, 10)); }} />
        </div>
        {err ? <p className="mt-2 text-sm text-danger" role="alert">{err}</p> : null}
        <Btn variant="dark" block className="mt-6" type="submit">
          {L("Continue", "आगे बढ़ें")} <ArrowRight className="size-4" />
        </Btn>
      </form>
      <details className="mt-8 rounded-xl bg-sky p-3 text-sm" open>
        <summary className="flex cursor-pointer items-center gap-2 font-semibold text-navy">
          <Info className="size-4" /> {L("Demo accounts (OTP 123456)", "डेमो खाते (OTP 123456)")}
        </summary>
        <ul className="mt-2 divide-y divide-white">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.mobile}>
              <button type="button" onClick={() => { setMobile(a.mobile); submit(a.mobile); }} className="flex w-full items-center justify-between py-2 text-left">
                <span>
                  <span className="block font-medium text-ink">{a.label}</span>
                  <span className="block text-xs text-muted">{a.hint}</span>
                </span>
                <span className="font-mono text-xs text-navy">{a.mobile}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">{L("Any other number starts new partner onboarding.", "कोई अन्य नंबर नया पार्टनर ऑनबोर्डिंग शुरू करेगा।")}</p>
      </details>
    </main>
  );
}
