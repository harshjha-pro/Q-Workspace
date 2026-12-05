"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BellRing } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { Btn, toast } from "@/components/ui";

/** Screen 9 – Notification Permission */
function Inner() {
  const L = useL();
  const router = useRouter();
  const next = useSearchParams().get("next") || "/access/";
  const { me, act } = useStore();
  const finish = (push: boolean) => {
    if (me) act.setPrefs(me.id, { notifAsked: true, notif: { stage: true, docs: true, settlement: true, announcements: true, whatsapp: true, sms: true, push } });
    router.replace(next);
  };
  const allow = async () => {
    if (typeof Notification === "undefined") {
      toast(L("Notifications are not supported on this browser", "इस ब्राउज़र पर सूचनाएँ समर्थित नहीं हैं"), "error");
      return finish(false);
    }
    const res = await Notification.requestPermission();
    toast(res === "granted" ? L("Notifications enabled", "सूचनाएँ चालू") : L("You can enable notifications later in Settings", "आप बाद में सेटिंग्स में सूचनाएँ चालू कर सकते हैं"));
    finish(res === "granted");
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center bg-white px-6 pt-24 text-center">
      <BellRing className="size-20 text-navy" fill="currentColor" strokeWidth={1.2} />
      <h1 className="mt-6 text-2xl font-bold">{L("Allow Notifications?", "सूचनाएँ अनुमति दें?")}</h1>
      <p className="mt-3 text-[15px] text-ink">{L("Get updates on referral status, document requests and settlement reminders.", "रेफ़रल स्थिति, दस्तावेज़ अनुरोध और सेटलमेंट रिमाइंडर के अपडेट पाएँ।")}</p>
      <div className="mt-auto w-full space-y-3 pb-12">
        <Btn block onClick={allow}>{L("Allow", "अनुमति दें")}</Btn>
        <Btn variant="ghost" block onClick={() => finish(false)}>{L("Not Now", "अभी नहीं")}</Btn>
      </div>
    </main>
  );
}

export default function NotificationPermission() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
