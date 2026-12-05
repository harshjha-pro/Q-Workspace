"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CheckCircle2, ClipboardList, Clock, LogOut, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { Banner, Btn } from "@/components/ui";

/** Screen 6 – Onboarding Status */
export default function OnboardingStatus() {
  const L = useL();
  const router = useRouter();
  const { me, partner, act } = useStore();
  useEffect(() => {
    if (!me) router.replace("/welcome/");
  }, [me, router]);
  if (!me || !partner) return null;
  const s = partner.status;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center bg-white px-6 pt-20 text-center">
      {s === "pending_review" && (
        <>
          <div className="relative flex size-28 items-center justify-center rounded-3xl bg-sky">
            <ClipboardList className="size-14 text-blue" strokeWidth={1.5} />
            <Clock className="absolute -bottom-2 -right-2 size-10 rounded-full bg-blue p-1.5 text-white" />
          </div>
          <h1 className="mt-6 text-2xl font-bold">{L("Under Review", "समीक्षा में")}</h1>
          <p className="mt-2 text-sm text-muted">{L("Your partner request is under review by our team. You will be notified soon.", "आपका पार्टनर अनुरोध हमारी टीम द्वारा समीक्षा में है। आपको जल्द सूचित किया जाएगा।")}</p>
          <div className="mt-6 w-full rounded-2xl bg-sky px-4 py-3 text-sm text-navy">{L("Expected time:", "अनुमानित समय:")} <b>{L("Within 24 hours", "24 घंटे के भीतर")}</b></div>
          <p className="mt-3 text-xs text-muted">{partner.centreName} · {partner.code}</p>
        </>
      )}
      {s === "needs_info" && (
        <>
          <AlertTriangle className="size-20 text-warning" strokeWidth={1.5} />
          <h1 className="mt-4 text-2xl font-bold">{L("Missing Information", "जानकारी अधूरी है")}</h1>
          <p className="mt-2 text-sm text-muted">{L("Please fix the following and resubmit:", "कृपया निम्न ठीक करें और दोबारा जमा करें:")}</p>
          <div className="mt-4 w-full text-left"><Banner tone="orange">{partner.statusReason ?? "—"}{partner.missingInfo?.length ? <ul className="mt-1 list-disc pl-4">{partner.missingInfo.map((m) => <li key={m}>{m}</li>)}</ul> : null}</Banner></div>
          <Btn variant="dark" block className="mt-6" href="/onboarding/">{L("Fix and Resubmit", "ठीक करें और दोबारा जमा करें")}</Btn>
        </>
      )}
      {s === "active" && (
        <>
          <CheckCircle2 className="size-20 text-green" strokeWidth={1.5} />
          <h1 className="mt-4 text-2xl font-bold">{L("You're approved!", "आप स्वीकृत हैं!")}</h1>
          <Btn block className="mt-6" href="/partner/">{L("Open my workspace", "मेरा वर्कस्पेस खोलें")}</Btn>
        </>
      )}
      <div className="mt-auto w-full pb-10">
        {s === "pending_review" ? <Btn variant="dark" block onClick={() => router.refresh()} href="/access/">{L("Go to Home", "होम पर जाएँ")}</Btn> : null}
        <button onClick={() => { act.logout(); router.replace("/welcome/"); }} className="mx-auto mt-4 flex items-center gap-2 text-sm text-muted"><LogOut className="size-4" /> {L("Log out", "लॉग आउट")}</button>
      </div>
    </main>
  );
}
