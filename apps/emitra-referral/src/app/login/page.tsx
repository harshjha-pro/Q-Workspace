"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Btn, Input } from "@/components/ui";
import { useL } from "@/lib/i18n/LanguageProvider";
import { useStore } from "@/lib/store";
import { ProfilePicker, useSignIn } from "@/components/profile-picker";

/** Screen 2 – Mobile Number Login */
export default function Login() {
  const L = useL();
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const { db } = useStore();
  const signIn = useSignIn();
  // No OTP: a registered number opens its account, a new number starts onboarding.
  const submit = (m = mobile) => {
    if (!/^[6-9]\d{9}$/.test(m)) return setErr(L("Enter a valid 10-digit mobile number", "मान्य 10 अंकों का मोबाइल नंबर दर्ज करें"));
    const user = db.users.find((u) => u.mobile === m);
    if (user) return signIn(user);
    sessionStorage.setItem("emr.otp.mobile", m);
    router.push("/onboarding/");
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
      <h2 className="mb-3 mt-8 text-sm font-semibold text-muted">{L("Or tap a profile", "या प्रोफ़ाइल पर टैप करें")}</h2>
      <ProfilePicker />
      <p className="mt-2 pb-6 text-center text-xs text-muted">{L("A new number starts partner onboarding.", "नया नंबर पार्टनर ऑनबोर्डिंग शुरू करेगा।")}</p>
    </main>
  );
}
