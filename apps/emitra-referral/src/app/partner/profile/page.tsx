"use client";

import { Store, Percent, Users, Bell, Settings, CloudOff, HelpCircle, GraduationCap, Phone, MessageCircle, IdCard, LogOut, BarChart3 } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePartner } from "@/components/partner";
import { Avatar, Btn, Card, KV, List, Pill, Row, Screen, IconTile, fmtDate } from "@/components/ui";

/** Screen 50 – My Profile / My Centre */
export default function Profile() {
  const { me, partner, db, act, L, can } = usePartner();
  const router = useRouter();
  const st = db.settings;
  const owner = me!.role === "partner_owner";
  const subs = db.users.filter((u) => u.partnerId === partner.id && u.role === "partner_subuser");
  return (
    <Screen title={L("My Centre", "मेरा केंद्र")}>
      <Card className="flex items-center gap-4">
        <Avatar name={partner.centreName} size="lg" />
        <div className="min-w-0">
          <div className="text-lg font-bold">{partner.centreName}</div>
          <div className="text-sm text-muted">{partner.area}, {partner.city}</div>
          <div className="mt-1 flex gap-2"><Pill tone="blue">ID {partner.code}</Pill><Pill tone="green">{L("Active", "सक्रिय")}</Pill></div>
        </div>
      </Card>
      <Card>
        <KV k={L("Owner", "मालिक")} v={partner.ownerName} />
        <KV k={L("Mobile", "मोबाइल")} v={`+91 ${partner.ownerMobile}`} />
        <KV k={L("Address", "पता")} v={<span className="text-right">{partner.address}</span>} />
        <KV k={L("Partner since", "पार्टनर कब से")} v={fmtDate(partner.createdAt)} />
        {me!.role === "partner_subuser" ? <KV k={L("You", "आप")} v={`${me!.name} (${L("operator", "ऑपरेटर")})`} /> : null}
        {owner ? <KV k="UPI" v={partner.bank.upi} /> : null}
      </Card>
      <List>
        <Row href="/partner/profile/rates/" left={<IconTile icon={Percent} tone="green" size="sm" />} title={L("My Service Rates", "मेरी सेवा दरें")} />
        {can("view_analytics") ? <Row href="/partner/history/month/" left={<IconTile icon={BarChart3} size="sm" />} title={L("Business History", "व्यवसाय इतिहास")} /> : null}
        {owner ? <Row href="/partner/profile/users/" left={<IconTile icon={Users} tone="purple" size="sm" />} title={L("Sub-users", "सब-यूज़र")} sub={`${subs.filter((u) => u.active).length} ${L("active", "सक्रिय")}`} testId="row-subusers" /> : null}
        <Row href="/partner/notifications/" left={<IconTile icon={Bell} tone="orange" size="sm" />} title={L("Notifications", "सूचनाएँ")} />
        <Row href="/partner/profile/notifications/" left={<IconTile icon={Bell} tone="gray" size="sm" />} title={L("Notification Preferences", "सूचना प्राथमिकताएँ")} />
        <Row href="/partner/profile/settings/" left={<IconTile icon={Settings} tone="gray" size="sm" />} title={L("Language & Settings", "भाषा और सेटिंग")} testId="row-settings" />
        <Row href="/partner/outbox/" left={<IconTile icon={CloudOff} tone="blue" size="sm" />} title={L("Offline & Outbox", "ऑफ़लाइन और आउटबॉक्स")} />
        <Row href="/partner/training/" left={<IconTile icon={GraduationCap} tone="orange" size="sm" />} title={L("Training Mode", "प्रशिक्षण मोड")} />
        <Row href="/partner/help/" left={<IconTile icon={HelpCircle} tone="green" size="sm" />} title={L("Help & Support", "सहायता")} />
      </List>
      <Card>
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><IdCard className="size-4" />{L("Support contact", "सहायता संपर्क")}</div>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="outline" icon={Phone} href={`tel:${st.supportPhone}`}>{L("Call", "कॉल")}</Btn>
          <Btn variant="outline" icon={MessageCircle} href={`https://wa.me/91${st.supportWhatsapp}`}>WhatsApp</Btn>
        </div>
      </Card>
      <Btn variant="danger-outline" block icon={LogOut} onClick={() => { act.logout(); router.replace("/welcome/"); }}>{L("Log out", "लॉग आउट")}</Btn>
      <p className="text-center text-xs text-muted"><Store className="mr-1 inline size-3" />eMitra Referral Workspace · v1.0</p>
    </Screen>
  );
}
