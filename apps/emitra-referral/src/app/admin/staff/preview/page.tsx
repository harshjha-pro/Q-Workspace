"use client";

import { Suspense } from "react";
import { Eye, Pencil, Lock } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { PERM_INFO } from "@/components/admin-staff";
import { Banner, Card, Screen, useParam } from "@/components/ui";
import { STAFF_PERMS } from "@/lib/store/types";

/** Screen 116 – Permission Preview (what the staff member can view and manage) */
function Inner() {
  const { db, L } = useAdmin();
  const sid = useParam("id");
  const u = db.users.find((x) => x.id === sid && x.role === "admin_staff");
  if (!u) return <Screen title={L("Preview", "पूर्वावलोकन")} back="/admin/staff/"><Banner tone="red">{L("Staff member not found", "स्टाफ़ सदस्य नहीं मिला")}</Banner></Screen>;
  const on = STAFF_PERMS.filter((k) => u.staffPerms?.[k]);
  const off = STAFF_PERMS.filter((k) => !u.staffPerms?.[k]);
  return (
    <Screen title={L("Permission Preview", "अनुमति पूर्वावलोकन")} back={`/admin/staff/permissions/?id=${u.id}`} sub={u.name}>
      <Banner tone="blue">{L("This is what", "यह वह है जो")} {u.name} {L("sees in the admin app.", "एडमिन ऐप में देखते हैं।")}</Banner>
      {on.map((k) => (
        <Card key={k}>
          <div className="font-semibold">{L(PERM_INFO[k].en, PERM_INFO[k].hi)}</div>
          <div className="mt-1 flex gap-2 text-sm"><Eye className="size-4 shrink-0 text-blue" /><span><b>{L("Can view", "देख सकते हैं")}:</b> {PERM_INFO[k].view}</span></div>
          <div className="mt-1 flex gap-2 text-sm"><Pencil className="size-4 shrink-0 text-green" /><span><b>{L("Can manage", "प्रबंधित कर सकते हैं")}:</b> {PERM_INFO[k].manage}</span></div>
        </Card>
      ))}
      {off.length ? <Card className="bg-slate-50"><div className="mb-1 flex items-center gap-2 font-semibold text-muted"><Lock className="size-4" />{L("No access", "पहुँच नहीं")}</div><div className="text-sm text-muted">{off.map((k) => PERM_INFO[k].en).join(" · ")}</div></Card> : null}
      <p className="text-center text-xs text-muted">{L("Tabs without access show a ‘No access’ screen. Archived documents always need a reason and are logged.", "बिना पहुँच वाले टैब पर 'पहुँच नहीं' दिखता है। संग्रहीत दस्तावेज़ हमेशा कारण माँगते हैं और लॉग होते हैं।")}</p>
    </Screen>
  );
}

export default function Preview() {
  return <Staff p="staff" what="permission preview"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
