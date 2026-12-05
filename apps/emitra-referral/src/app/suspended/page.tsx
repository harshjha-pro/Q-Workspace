"use client";

import { useRouter } from "next/navigation";
import { Headphones, LogOut, Pause, MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { Btn } from "@/components/ui";

/** Screen 7 – Account Suspended */
export default function Suspended() {
  const L = useL();
  const router = useRouter();
  const { me, partner, db, act } = useStore();
  const reason = partner?.statusReason ?? (me && !me.active ? L("Your user account has been deactivated by the account owner.", "आपका खाता मालिक द्वारा निष्क्रिय किया गया है।") : "—");
  const last = partner?.statusHistory.filter((h) => h.status === "suspended").pop();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center bg-white px-6 pt-20 text-center">
      <span className="flex size-24 items-center justify-center rounded-full bg-danger text-white"><Pause className="size-12" fill="currentColor" /></span>
      <h1 className="mt-6 text-2xl font-bold text-danger">{L("Account Suspended", "खाता निलंबित")}</h1>
      <p className="mt-3 text-[15px] text-ink">{L("Your account has been suspended due to:", "आपका खाता निलंबित किया गया है, कारण:")} <b>{reason}</b></p>
      {last ? <p className="mt-1 text-xs text-muted">{new Date(last.at).toLocaleDateString("en-IN")}</p> : null}
      <div className="mt-6 w-full rounded-2xl bg-red-50 px-4 py-3 text-sm text-danger">
        {L("You can't submit new referrals or upload documents. Your business and payment history is safe. Contact support for further assistance.", "आप नए रेफ़रल जमा नहीं कर सकते। आपका व्यवसाय और भुगतान इतिहास सुरक्षित है। सहायता के लिए संपर्क करें।")}
      </div>
      <div className="mt-auto w-full space-y-3 pb-10">
        <Btn variant="dark" block icon={Headphones} href={`tel:${db.settings.supportPhone}`}>{L("Contact Support", "सहायता से संपर्क करें")}</Btn>
        <Btn variant="outline" block icon={MessageCircle} href={`https://wa.me/91${db.settings.supportWhatsapp}?text=${encodeURIComponent(`Account suspended: ${partner?.code ?? me?.mobile}`)}`}>WhatsApp</Btn>
        <button onClick={() => { act.logout(); router.replace("/welcome/"); }} className="mx-auto flex items-center gap-2 text-sm text-muted"><LogOut className="size-4" /> {L("Log out", "लॉग आउट")}</button>
      </div>
    </main>
  );
}
