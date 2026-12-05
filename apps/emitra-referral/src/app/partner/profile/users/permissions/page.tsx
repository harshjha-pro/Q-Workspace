"use client";

import { Suspense } from "react";
import { FilePlus, Upload, ListChecks, Wallet, BarChart3 } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Avatar, Banner, Btn, Card, NoAccess, Screen, Toggle, toast, useParam } from "@/components/ui";
import type { SubPerm } from "@/lib/store/types";

const PERMS: { key: SubPerm; icon: typeof FilePlus; en: string; hi: string; sub: string }[] = [
  { key: "create_referral", icon: FilePlus, en: "Create referral", hi: "रेफ़रल बनाएँ", sub: "Start and submit new referrals" },
  { key: "upload_documents", icon: Upload, en: "Upload documents", hi: "दस्तावेज़ अपलोड", sub: "Capture and replace documents" },
  { key: "view_referrals", icon: ListChecks, en: "View referrals", hi: "रेफ़रल देखें", sub: "See the centre's referral list and status" },
  { key: "view_earnings", icon: Wallet, en: "View earnings", hi: "कमाई देखें", sub: "Commission, statements and payments" },
  { key: "view_analytics", icon: BarChart3, en: "View analytics", hi: "विश्लेषण देखें", sub: "Business history charts" },
];

/** Screen 52 – Sub-user Permissions */
function Inner() {
  const { me, db, partner, act, L } = usePartner();
  const id = useParam("id");
  const u = db.users.find((x) => x.id === id && x.partnerId === partner.id && x.role === "partner_subuser");
  if (me!.role !== "partner_owner") return <NoAccess what="manage sub-users" />;
  if (!u) return <Screen title={L("Permissions", "अनुमतियाँ")} back><Banner tone="red">{L("Sub-user not found", "सब-यूज़र नहीं मिला")}</Banner></Screen>;
  const perms = u.subPerms!;
  return (
    <Screen title={L("Permissions", "अनुमतियाँ")} back="/partner/profile/users/">
      <Card className="flex items-center gap-3"><Avatar name={u.name} /><div><div className="font-semibold">{u.name}</div><div className="text-xs text-muted">+91 {u.mobile}</div></div></Card>
      <Card className="px-4 py-2">
        {PERMS.map((p) => (
          <Toggle key={p.key} icon={p.icon} label={L(p.en, p.hi)} sub={p.sub} checked={perms[p.key]}
            onChange={(v) => act.updateUser(u.id, { subPerms: { ...perms, [p.key]: v } }, `${p.en} ${v ? "allowed" : "removed"}`)} />
        ))}
      </Card>
      {u.active ? (
        <Btn variant="danger-outline" block onClick={() => { act.updateUser(u.id, { active: false }, "deactivated"); toast(L("Sub-user deactivated", "सब-यूज़र निष्क्रिय")); }} data-testid="deactivate-sub">{L("Deactivate sub-user", "सब-यूज़र निष्क्रिय करें")}</Btn>
      ) : (
        <Btn variant="outline" block onClick={() => { act.updateUser(u.id, { active: true }, "reactivated"); toast(L("Sub-user reactivated", "सब-यूज़र सक्रिय")); }}>{L("Reactivate sub-user", "सब-यूज़र फिर सक्रिय करें")}</Btn>
      )}
      <p className="text-center text-xs text-muted">{L("Changes apply immediately and are recorded in the audit log.", "बदलाव तुरंत लागू होते हैं और ऑडिट लॉग में दर्ज होते हैं।")}</p>
    </Screen>
  );
}

export default function SubPerms() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
