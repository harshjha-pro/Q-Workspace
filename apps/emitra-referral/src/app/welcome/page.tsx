"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Globe, Landmark, Store } from "lucide-react";
import { useLang, useL } from "@/lib/i18n/LanguageProvider";
import { useStore } from "@/lib/store";
import { ProfilePicker, homeOf } from "@/components/profile-picker";

/** Screen 1 – Welcome & Language, with one-tap profile sign-in */
export default function Welcome() {
  const { lang, setLang } = useLang();
  const L = useL();
  const { me } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (me) router.replace(homeOf(me));
  }, [me, router]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-white px-5 pb-8 pt-10">
      <div className="text-center">
        <div className="text-4xl font-extrabold tracking-tight text-navy">eMitra</div>
        <div className="text-lg font-semibold text-navy">Referral Workspace</div>
        <div className="mt-2 text-sm font-semibold text-green">{L("Refer • Track • Earn", "रेफ़र करें • ट्रैक करें • कमाएँ")}</div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Language">
        {([
          ["hi", "हिंदी"],
          ["en", "English"],
        ] as const).map(([k, label]) => (
          <button key={k} role="radio" aria-checked={lang === k} onClick={() => setLang(k)} className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-[15px] font-semibold ${lang === k ? "border-navy bg-navy text-white" : "border-line bg-white text-ink"}`}>
            <Globe className="size-4" /> {label}
          </button>
        ))}
      </div>
      <h1 className="mb-3 mt-7 text-lg font-bold text-ink">{L("Tap your profile to open", "खोलने के लिए अपनी प्रोफ़ाइल पर टैप करें")}</h1>
      <ProfilePicker />
      <Link href="/login/" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-dashed border-line py-3 text-sm font-semibold text-blue">
        <Store className="size-4" /> {L("Other mobile / register new centre", "अन्य मोबाइल / नया केंद्र पंजीकृत करें")}
      </Link>
      <div className="mt-auto flex items-center justify-center gap-1 pt-6 text-xs text-muted">
        <Landmark className="size-3.5" /> {L("For registered eMitra centres and admin team", "पंजीकृत ई-मित्र केंद्रों और एडमिन टीम के लिए")}
      </div>
    </main>
  );
}
