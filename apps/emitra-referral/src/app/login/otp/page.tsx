"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Banner, Btn } from "@/components/ui";
import { useL, useLang } from "@/lib/i18n/LanguageProvider";
import { useStore } from "@/lib/store";
import { DEMO_OTP } from "@/lib/store/seed";

/** Screen 3 – OTP Verification */
export default function Otp() {
  const L = useL();
  const { lang } = useLang();
  const router = useRouter();
  const { db, act } = useStore();
  const [mobile, setMobile] = useState("");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [err, setErr] = useState<string | null>(null);
  const [left, setLeft] = useState(30);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const m = sessionStorage.getItem("emr.otp.mobile");
    if (!m) return router.replace("/login/");
    setMobile(m);
    refs.current[0]?.focus();
    // WebOTP auto-fill where supported (Android Chrome).
    if ("OTPCredential" in window) {
      const ac = new AbortController();
      (navigator.credentials as unknown as { get: (o: object) => Promise<{ code?: string } | null> })
        .get({ otp: { transport: ["sms"] }, signal: ac.signal })
        .then((c) => c?.code && setDigits(c.code.slice(0, 6).split("")))
        .catch(() => {});
      return () => ac.abort();
    }
  }, [router]);

  useEffect(() => {
    const t = setInterval(() => {
      const sent = Number(sessionStorage.getItem("emr.otp.sentAt") || Date.now());
      setLeft(Math.max(0, 30 - Math.floor((Date.now() - sent) / 1000)));
    }, 500);
    return () => clearInterval(t);
  }, []);

  const verify = (code: string) => {
    if (code.length < 6) return;
    if (code !== DEMO_OTP) {
      setErr(L("Incorrect OTP. Please try again.", "गलत OTP। कृपया पुनः प्रयास करें।"));
      setDigits(["", "", "", "", "", ""]);
      refs.current[0]?.focus();
      return;
    }
    const user = db.users.find((u) => u.mobile === mobile);
    if (!user) {
      router.replace("/onboarding/");
      return;
    }
    act.login(user.id);
    act.setPrefs(user.id, { lang });
    router.replace(user.role === "admin_owner" || user.role === "admin_staff" ? "/admin/" : "/partner/");
  };

  const setAt = (i: number, v: string) => {
    setErr(null);
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      const all = clean.slice(0, 6).split("");
      const next = [...digits];
      all.forEach((c, j) => (next[i + j] = c));
      setDigits(next.slice(0, 6));
      refs.current[Math.min(5, i + all.length)]?.focus();
      verify(next.slice(0, 6).join(""));
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
    verify(next.join(""));
  };

  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-6 pt-4">
      <button aria-label="Back" onClick={() => router.push("/login/")} className="-ml-2 rounded-full p-2 hover:bg-canvas">
        <ArrowLeft className="size-5" />
      </button>
      <div className="mt-4 text-center">
        <div className="text-3xl font-extrabold text-navy">eMitra</div>
        <div className="text-xs font-semibold text-navy">Referral Workspace</div>
      </div>
      <h1 className="mt-8 text-center text-xl font-bold">{L("Enter OTP", "OTP दर्ज करें")}</h1>
      <p className="mt-2 text-center text-sm text-muted">
        {L("We have sent a 6-digit OTP to", "हमने 6 अंकों का OTP भेजा है")} <span className="font-semibold text-ink">+91 {mobile.slice(0, 5)} {mobile.slice(5)}</span>
      </p>
      <div className="mt-8 flex justify-between gap-2" role="group" aria-label="One-time password">
        {digits.map((d, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`Digit ${i + 1}`}
            maxLength={i === 0 ? 6 : 1}
            onChange={(e) => setAt(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === "Backspace" && !d && i > 0) refs.current[i - 1]?.focus(); }}
            className={`h-14 w-12 rounded-xl border text-center text-xl font-bold outline-none focus:border-blue focus:ring-2 focus:ring-blue/20 ${err ? "border-danger" : "border-line"}`} />
        ))}
      </div>
      {err ? <p className="mt-3 text-center text-sm text-danger" role="alert">{err}</p> : null}
      <div className="mt-6 text-center text-sm">
        {left > 0 ? (
          <span className="text-muted">{L("Resend OTP in", "OTP दोबारा भेजें")} 00:{String(left).padStart(2, "0")}</span>
        ) : (
          <button className="font-semibold text-blue" onClick={() => { sessionStorage.setItem("emr.otp.sentAt", String(Date.now())); setLeft(30); }}>
            {L("Resend OTP", "OTP दोबारा भेजें")}
          </button>
        )}
      </div>
      <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />{L("or", "या")}<span className="h-px flex-1 bg-line" /></div>
      <Btn variant="ghost" block onClick={() => router.push("/login/")}>{L("Change Number", "नंबर बदलें")}</Btn>
      <div className="mt-6"><Banner tone="blue">{L("Demo mode: use OTP", "डेमो मोड: OTP")} <b>{DEMO_OTP}</b></Banner></div>
    </main>
  );
}
