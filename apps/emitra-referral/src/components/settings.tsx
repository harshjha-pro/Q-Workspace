"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Languages, Type, Lock, Fingerprint, Signal, RotateCcw, LogOut, BellRing, MessageCircle, Smartphone, Bell } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL, useLang } from "@/lib/i18n/LanguageProvider";
import { biometricAvailable, registerBiometric } from "@/lib/security";
import type { Prefs } from "@/lib/store/types";
import { Banner, Btn, Card, Chips, Modal, SectionTitle, Toggle, toast } from "./ui";

/** Screens 55 / 126 – language, text size, app lock, biometrics, low-data. */
export function PersonalSettings({ returnTo }: { returnTo: string }) {
  const L = useL();
  const { setLang } = useLang();
  const { me, prefs, act } = useStore();
  const router = useRouter();
  const [bio, setBio] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => { biometricAvailable().then(setBio); }, []);
  const set = (p: Partial<Prefs>) => act.setPrefs(me!.id, p);
  return (
    <>
      <Card>
        <SectionTitle><span className="flex items-center gap-2"><Languages className="size-4" />{L("Language", "भाषा")}</span></SectionTitle>
        <Chips value={prefs.lang} onChange={(v) => { setLang(v); set({ lang: v }); }} options={[{ value: "hi", label: "हिंदी" }, { value: "en", label: "English" }]} />
      </Card>
      <Card>
        <SectionTitle><span className="flex items-center gap-2"><Type className="size-4" />{L("Text size", "अक्षर का आकार")}</span></SectionTitle>
        <Chips value={String(prefs.textSize) as "0" | "1" | "2"} onChange={(v) => set({ textSize: Number(v) as 0 | 1 | 2 })} options={[{ value: "0", label: <span className="text-sm">A</span> }, { value: "1", label: <span className="text-base">A</span> }, { value: "2", label: <span className="text-lg">A</span> }]} />
        <p className="mt-2 text-sm text-muted">{L("Preview: Referral RJ14 updated to Documents Verified.", "पूर्वावलोकन: रेफ़रल अपडेट – दस्तावेज़ सत्यापित।")}</p>
      </Card>
      <Card className="space-y-0 px-4 py-2">
        <Toggle icon={Lock} label={L("App lock (PIN)", "ऐप लॉक (पिन)")} sub={prefs.pinHash ? L("PIN is set", "पिन सेट है") : L("Ask for a PIN when the app opens", "ऐप खोलते समय पिन माँगें")} checked={prefs.appLock && !!prefs.pinHash}
          onChange={(v) => { if (v) router.push(`/lock/?setup=1&next=${encodeURIComponent(returnTo)}`); else { set({ appLock: false, pinHash: undefined, biometricId: undefined }); toast(L("App lock turned off", "ऐप लॉक बंद")); } }} />
        <Toggle icon={Fingerprint} label={L("Fingerprint / phone unlock", "फ़िंगरप्रिंट / फ़ोन से अनलॉक")} sub={!bio ? L("Not available on this device", "इस डिवाइस पर उपलब्ध नहीं") : !prefs.pinHash ? L("Set a PIN first", "पहले पिन सेट करें") : undefined}
          disabled={!bio || !prefs.pinHash} checked={!!prefs.biometricId}
          onChange={async (v) => {
            if (!v) return set({ biometricId: undefined });
            try { set({ biometricId: await registerBiometric(me!.id, me!.name) }); toast(L("Fingerprint unlock enabled", "फ़िंगरप्रिंट अनलॉक चालू")); }
            catch { toast(L("Could not register fingerprint", "फ़िंगरप्रिंट दर्ज नहीं हो सका"), "error"); }
          }} />
        <Toggle icon={Signal} label={L("Low-data mode", "कम डेटा मोड")} sub={L("Hide thumbnails, compress photos more", "थंबनेल छिपाएँ, फ़ोटो ज़्यादा कंप्रेस करें")} checked={prefs.lowData} onChange={(v) => set({ lowData: v })} />
      </Card>
      <Btn variant="outline" block icon={LogOut} onClick={() => { act.logout(); router.replace("/welcome/"); }} data-testid="logout">{L("Log out", "लॉग आउट")}</Btn>
      <Btn variant="ghost" block icon={RotateCcw} onClick={() => setConfirmReset(true)}>{L("Reset demo data", "डेमो डेटा रीसेट करें")}</Btn>
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title={L("Reset demo data?", "डेमो डेटा रीसेट करें?")}>
        <p className="text-sm text-muted">{L("All data on this phone (referrals, payments, settings) will be replaced with fresh sample data.", "इस फ़ोन का सारा डेटा नए नमूना डेटा से बदल जाएगा।")}</p>
        <Btn variant="danger" block className="mt-4" onClick={() => act.resetDemo()}>{L("Reset", "रीसेट")}</Btn>
      </Modal>
    </>
  );
}

/** Screens 54 / 126 – notification categories and channels, push permission and test. */
export function NotificationPrefs({ admin }: { admin?: boolean }) {
  const L = useL();
  const { me, prefs, act } = useStore();
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");
  useEffect(() => { setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission); }, []);
  const n = prefs.notif;
  const set = (p: Partial<Prefs["notif"]>) => act.setPrefs(me!.id, { notif: { ...n, ...p } });
  return (
    <>
      <Card className="space-y-0 px-4 py-2">
        <SectionTitle>{L("What to notify me about", "किन बातों की सूचना दें")}</SectionTitle>
        <Toggle label={admin ? L("Delayed cases & stage changes", "देरी वाले मामले और चरण बदलाव") : L("Stage changes", "चरण बदलाव")} checked={n.stage} onChange={(v) => set({ stage: v })} />
        <Toggle label={admin ? L("Partner approvals & activity", "पार्टनर अनुमोदन और गतिविधि") : L("Document requests", "दस्तावेज़ अनुरोध")} checked={n.docs} onChange={(v) => set({ docs: v })} />
        <Toggle label={admin ? L("Payments submitted", "जमा किए गए भुगतान") : L("Settlement reminders", "सेटलमेंट रिमाइंडर")} checked={n.settlement} onChange={(v) => set({ settlement: v })} />
        <Toggle label={L("Announcements", "घोषणाएँ")} checked={n.announcements} onChange={(v) => set({ announcements: v })} />
      </Card>
      <Card className="space-y-0 px-4 py-2">
        <SectionTitle>{L("Channels", "माध्यम")}</SectionTitle>
        <Toggle icon={Bell} label={L("Push notifications", "पुश सूचनाएँ")} checked={n.push} onChange={(v) => set({ push: v })} />
        <Toggle icon={MessageCircle} label="WhatsApp" checked={n.whatsapp} onChange={(v) => set({ whatsapp: v })} />
        <Toggle icon={Smartphone} label="SMS" checked={n.sms} onChange={(v) => set({ sms: v })} />
      </Card>
      {perm === "granted" ? (
        <Btn variant="outline" block icon={BellRing} onClick={() => { act.testPush(); toast(L("Test notification sent", "परीक्षण सूचना भेजी")); }}>{L("Send test notification", "परीक्षण सूचना भेजें")}</Btn>
      ) : perm === "unsupported" ? (
        <Banner tone="gray">{L("This browser does not support push notifications.", "यह ब्राउज़र पुश सूचनाएँ समर्थित नहीं करता।")}</Banner>
      ) : perm === "denied" ? (
        <Banner tone="orange">{L("Notifications are blocked. Allow them in your browser/phone settings for this site.", "सूचनाएँ ब्लॉक हैं। ब्राउज़र/फ़ोन सेटिंग में इस साइट के लिए अनुमति दें।")}</Banner>
      ) : (
        <Btn block icon={BellRing} onClick={async () => setPerm(await Notification.requestPermission())}>{L("Allow push notifications", "पुश सूचनाओं की अनुमति दें")}</Btn>
      )}
    </>
  );
}
