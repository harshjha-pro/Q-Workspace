"use client";

import { ArrowRight, Car, IdCard, Globe, Landmark } from "lucide-react";
import { Btn } from "@/components/ui";
import { useLang, useL } from "@/lib/i18n/LanguageProvider";

/** Screen 1 – Welcome & Language */
export default function Welcome() {
  const { lang, setLang } = useLang();
  const L = useL();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-white px-6 pb-8 pt-14">
      <div className="text-center">
        <div className="text-4xl font-extrabold tracking-tight text-navy">eMitra</div>
        <div className="text-lg font-semibold text-navy">Referral Workspace</div>
        <div className="mt-3 text-sm font-semibold text-green">{L("Refer • Track • Earn", "रेफ़र करें • ट्रैक करें • कमाएँ")}</div>
      </div>
      <div className="relative mx-auto mt-10 flex h-36 w-60 items-center justify-center rounded-3xl bg-sky" aria-hidden>
        <IdCard className="absolute left-8 top-8 size-16 text-blue" strokeWidth={1.5} />
        <Car className="absolute bottom-6 right-8 size-16 text-navy" strokeWidth={1.5} />
      </div>
      <p className="mt-6 text-center text-[15px] text-ink">{L("Your RTO Referral Partner Workspace", "आपका आरटीओ रेफ़रल पार्टनर वर्कस्पेस")}</p>
      <div className="mt-auto pt-8">
        <div className="mb-2 text-sm text-muted">{L("Select Language", "भाषा चुनें")}</div>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Language">
          {([
            ["hi", "हिंदी"],
            ["en", "English"],
          ] as const).map(([k, label]) => (
            <button key={k} role="radio" aria-checked={lang === k} onClick={() => setLang(k)} className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-[15px] font-semibold ${lang === k ? "border-navy bg-navy text-white" : "border-line bg-white text-ink"}`}>
              <Globe className="size-4" /> {label}
            </button>
          ))}
        </div>
        <Btn variant="dark" block className="mt-5" href="/login/">
          {L("Get Started", "शुरू करें")} <ArrowRight className="size-4" />
        </Btn>
        <div className="mt-6 flex items-center justify-center gap-1 text-xs text-muted">
          <Landmark className="size-3.5" /> {L("For registered eMitra centres and admin team", "पंजीकृत ई-मित्र केंद्रों और एडमिन टीम के लिए")}
        </div>
      </div>
    </main>
  );
}
