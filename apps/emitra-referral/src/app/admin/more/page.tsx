"use client";

import { useRouter } from "next/navigation";
import { Users, Store, Layers, Percent, BarChart3, FileBarChart, UserCog, Archive, ScrollText, Settings, Upload, Megaphone, Bell, User, HeartPulse, Grid3X3, AlertTriangle, LayoutGrid, LogOut, KeyRound, type LucideIcon } from "lucide-react";
import { useAdmin } from "@/components/admin";
import { Avatar, Btn, Card, IconTile, List, Row, Screen, SectionTitle, type Tone } from "@/components/ui";
import type { StaffPerm } from "@/lib/store/types";

type Item = { href: string; en: string; hi: string; icon: LucideIcon; tone: Tone; perm?: StaffPerm; owner?: boolean };
const GROUPS: { en: string; hi: string; items: Item[] }[] = [
  { en: "Operations", hi: "संचालन", items: [
    { href: "/admin/attention/", en: "Needs Attention", hi: "ध्यान दें", icon: AlertTriangle, tone: "orange" },
    { href: "/admin/board/", en: "Referral Board", hi: "रेफ़रल बोर्ड", icon: LayoutGrid, tone: "blue", perm: "referrals" },
  ] },
  { en: "Partners", hi: "पार्टनर", items: [
    { href: "/admin/partners/", en: "Partners", hi: "पार्टनर", icon: Store, tone: "green", perm: "partners" },
    { href: "/admin/partners/health/", en: "Partner Health", hi: "पार्टनर स्वास्थ्य", icon: HeartPulse, tone: "red", perm: "partners" },
    { href: "/admin/partners/import/", en: "Bulk Partner Import", hi: "बल्क पार्टनर इम्पोर्ट", icon: Upload, tone: "gray", perm: "partners" },
  ] },
  { en: "Services & commission", hi: "सेवाएँ और कमीशन", items: [
    { href: "/admin/services/", en: "Service Catalogue", hi: "सेवा सूची", icon: Layers, tone: "blue", perm: "settings" },
    { href: "/admin/commission/", en: "Commission Settings", hi: "कमीशन सेटिंग", icon: Percent, tone: "green", perm: "settings" },
    { href: "/admin/commission/matrix/", en: "Commission Matrix", hi: "कमीशन मैट्रिक्स", icon: Grid3X3, tone: "purple", perm: "settings" },
  ] },
  { en: "Insights", hi: "विश्लेषण", items: [
    { href: "/admin/analytics/", en: "Analytics", hi: "विश्लेषण", icon: BarChart3, tone: "blue", perm: "analytics" },
    { href: "/admin/reports/", en: "Reports & Exports", hi: "रिपोर्ट और निर्यात", icon: FileBarChart, tone: "green", perm: "analytics" },
  ] },
  { en: "Team & documents", hi: "टीम और दस्तावेज़", items: [
    { href: "/admin/staff/", en: "Staff", hi: "स्टाफ़", icon: UserCog, tone: "purple", perm: "staff" },
    { href: "/admin/staff/presets/", en: "Role Presets", hi: "भूमिका प्रीसेट", icon: KeyRound, tone: "gray", perm: "staff" },
    { href: "/admin/archive/", en: "Document Archive", hi: "दस्तावेज़ आर्काइव", icon: Archive, tone: "gray", perm: "documents" },
    { href: "/admin/archive/requests/", en: "Archive Access Requests", hi: "आर्काइव एक्सेस अनुरोध", icon: Archive, tone: "orange", perm: "documents" },
    { href: "/admin/audit/", en: "Audit Log", hi: "ऑडिट लॉग", icon: ScrollText, tone: "blue", owner: true },
  ] },
  { en: "System", hi: "सिस्टम", items: [
    { href: "/admin/settings/", en: "Global Settings", hi: "वैश्विक सेटिंग", icon: Settings, tone: "gray", perm: "settings" },
    { href: "/admin/announcements/", en: "Announcements", hi: "घोषणाएँ", icon: Megaphone, tone: "purple", perm: "partners" },
    { href: "/admin/notifications/", en: "Notifications", hi: "सूचनाएँ", icon: Bell, tone: "orange" },
    { href: "/admin/profile/", en: "Profile & Settings", hi: "प्रोफ़ाइल और सेटिंग", icon: User, tone: "blue" },
  ] },
];

/** Admin "More" menu – every section the signed-in staff member is allowed to open. */
export default function More() {
  const { me, act, L, can } = useAdmin();
  const router = useRouter();
  return (
    <Screen title={L("More", "और")}>
      <Card className="flex items-center gap-3"><Avatar name={me.name} /><div><div className="font-semibold">{me.name}</div><div className="text-xs text-muted">{me.role === "admin_owner" ? L("Owner", "मालिक") : `${L("Staff", "स्टाफ़")} · ${me.preset ?? "custom"}`}</div></div></Card>
      {GROUPS.map((g) => {
        const items = g.items.filter((i) => (i.owner ? me.role === "admin_owner" || can("settings") : !i.perm || can(i.perm)));
        if (!items.length) return null;
        return (
          <section key={g.en}>
            <SectionTitle>{L(g.en, g.hi)}</SectionTitle>
            <List>{items.map((i) => <Row key={i.href} href={i.href} left={<IconTile icon={i.icon} tone={i.tone} size="sm" />} title={L(i.en, i.hi)} />)}</List>
          </section>
        );
      })}
      <Btn variant="danger-outline" block icon={LogOut} onClick={() => { act.logout(); router.replace("/welcome/"); }}>{L("Log out", "लॉग आउट")}</Btn>
    </Screen>
  );
}
