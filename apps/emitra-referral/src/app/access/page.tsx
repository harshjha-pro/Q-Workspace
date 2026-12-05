"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ChevronRight, ShieldCheck, Store, Users, LogOut } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { IconTile } from "@/components/ui";

/** Screen 4 – Role-based Access */
export default function Access() {
  const L = useL();
  const router = useRouter();
  const { me, act, prefs } = useStore();
  useEffect(() => {
    if (!me) router.replace("/welcome/");
  }, [me, router]);
  if (!me) return null;
  const roles = [
    { key: "admin_owner", title: "Admin", sub: L("Manage partners, referrals & reports", "पार्टनर, रेफ़रल और रिपोर्ट प्रबंधित करें"), icon: ShieldCheck, to: "/admin/" },
    { key: "admin_staff", title: L("Staff", "स्टाफ़"), sub: L("Process referrals, manage queue", "रेफ़रल प्रोसेस करें, कतार प्रबंधित करें"), icon: Users, to: "/admin/" },
    { key: "partner", title: L("eMitra Partner", "ई-मित्र पार्टनर"), sub: L("Submit referrals, track earnings", "रेफ़रल जमा करें, कमाई ट्रैक करें"), icon: Store, to: "/partner/" },
  ];
  const mine = (k: string) => (k === "partner" ? me.role === "partner_owner" || me.role === "partner_subuser" : me.role === k);
  const go = (to: string) => router.push(prefs.notifAsked ? to : `/notifications-permission/?next=${encodeURIComponent(to)}`);
  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white px-5 pt-12">
      <h1 className="text-2xl font-bold text-navy">{L("Welcome to", "स्वागत है")}<br />eMitra Workspace</h1>
      <p className="mt-1 text-sm text-muted">{L("Select your role to continue", "जारी रखने के लिए अपनी भूमिका चुनें")} · <b className="text-ink">{me.name}</b></p>
      <ul className="mt-6 space-y-3">
        {roles.map((r) => {
          const ok = mine(r.key);
          return (
            <li key={r.key}>
              <button disabled={!ok} onClick={() => go(r.to)} className={`card flex w-full items-center gap-3 p-4 text-left ${ok ? "hover:border-navy" : "opacity-45"}`} aria-label={`${r.title}${ok ? "" : " (not available for your account)"}`}>
                <IconTile icon={r.icon} tone="navy" />
                <span className="flex-1">
                  <span className="block font-semibold text-ink">{r.title}</span>
                  <span className="block text-xs text-muted">{ok ? r.sub : L("Not available for your account", "आपके खाते के लिए उपलब्ध नहीं")}</span>
                </span>
                <ChevronRight className="size-5 text-muted" />
              </button>
            </li>
          );
        })}
      </ul>
      <button onClick={() => { act.logout(); router.replace("/welcome/"); }} className="mx-auto mt-10 flex items-center gap-2 text-sm text-muted">
        <LogOut className="size-4" /> {L("Not you? Log out", "आप नहीं हैं? लॉग आउट करें")}
      </button>
    </main>
  );
}
