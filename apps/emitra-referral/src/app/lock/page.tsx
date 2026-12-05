"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Delete, Fingerprint, Lock, ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { sha256, verifyBiometric, biometricAvailable } from "@/lib/security";
import { toast } from "@/components/ui";

/** Screen 8 – App Lock (also used to set a new PIN with ?setup=1) */
function LockInner() {
  const L = useL();
  const router = useRouter();
  const sp = useSearchParams();
  const setup = sp.get("setup") === "1";
  const next = sp.get("next") || "/access/";
  const { me, prefs, act, setUnlocked } = useStore();
  const [pin, setPin] = useState("");
  const [first, setFirst] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [bio, setBio] = useState(false);
  useEffect(() => {
    if (!me) router.replace("/welcome/");
    biometricAvailable().then(setBio);
  }, [me, router]);

  const done = () => {
    setUnlocked(true);
    router.replace(next);
  };

  useEffect(() => {
    if (pin.length !== 4 || !me) return;
    (async () => {
      if (setup) {
        if (!first) {
          setFirst(pin);
          setPin("");
          return;
        }
        if (first !== pin) {
          setErr(L("PINs do not match. Try again.", "पिन मेल नहीं खाते। पुनः प्रयास करें।"));
          setFirst(null);
          setPin("");
          return;
        }
        act.setPrefs(me.id, { appLock: true, pinHash: await sha256(pin) });
        toast(L("App lock is on", "ऐप लॉक चालू है"));
        setUnlocked(true);
        router.replace(next);
        return;
      }
      if ((await sha256(pin)) === prefs.pinHash) done();
      else {
        setErr(L("Wrong PIN", "गलत पिन"));
        setPin("");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  const tryBio = async () => {
    if (!prefs.biometricId) return toast(L("Turn on fingerprint in Settings first", "पहले सेटिंग्स में फ़िंगरप्रिंट चालू करें"), "error");
    try {
      if (await verifyBiometric(prefs.biometricId)) done();
    } catch {
      toast(L("Fingerprint not recognised", "फ़िंगरप्रिंट पहचाना नहीं गया"), "error");
    }
  };

  const press = (k: string) => {
    setErr(null);
    if (k === "del") setPin((p) => p.slice(0, -1));
    else if (pin.length < 4) setPin((p) => p + k);
  };
  if (!me) return null;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center bg-white px-6 pt-14">
      {setup ? <button aria-label="Back" onClick={() => router.back()} className="self-start rounded-full p-2 hover:bg-canvas"><ArrowLeft className="size-5" /></button> : null}
      <Lock className="size-14 text-navy" fill="currentColor" strokeWidth={1.5} />
      <h1 className="mt-4 text-xl font-bold">{setup ? (first ? L("Confirm PIN", "पिन की पुष्टि करें") : L("Set a 4-digit PIN", "4 अंकों का पिन सेट करें")) : L("Enter PIN", "पिन दर्ज करें")}</h1>
      <p className="mt-1 text-center text-sm text-muted">{setup ? L("You'll use it to unlock the app", "ऐप खोलने के लिए इसका उपयोग करें") : L("Enter 4-digit PIN to unlock your account", "अपना खाता खोलने के लिए 4 अंकों का पिन दर्ज करें")}</p>
      <div className="mt-6 flex gap-4" aria-label={`${pin.length} of 4 digits entered`}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={`size-11 rounded-xl border-2 ${i < pin.length ? "border-navy bg-navy" : "border-line"}`} />)}
      </div>
      {err ? <p className="mt-3 text-sm text-danger" role="alert">{err}</p> : null}
      {!setup && bio ? <button onClick={tryBio} className="mt-5 flex items-center gap-2 text-sm font-semibold text-blue"><Fingerprint className="size-5" /> {L("Use Fingerprint", "फ़िंगरप्रिंट का उपयोग करें")}</button> : null}
      <div className="mt-auto grid w-full grid-cols-3 gap-3 pb-8">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "del"].map((k) =>
          k === "back" ? (
            <button key={k} aria-label="Log in again" onClick={() => { act.logout(); router.replace("/login/"); }} className="h-14 rounded-xl text-xs text-muted">{L("Forgot PIN?", "पिन भूल गए?")}</button>
          ) : (
            <button key={k} aria-label={k === "del" ? "Delete" : k} onClick={() => press(k)} className="flex h-14 items-center justify-center rounded-xl bg-canvas text-xl font-semibold active:bg-sky">
              {k === "del" ? <Delete className="size-5" /> : k}
            </button>
          ),
        )}
      </div>
    </main>
  );
}

export default function LockPage() {
  return <Suspense fallback={null}><LockInner /></Suspense>;
}
