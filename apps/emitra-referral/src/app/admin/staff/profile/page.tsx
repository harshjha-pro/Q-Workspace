"use client";

import { Suspense, useState } from "react";
import { KeyRound, Eye, Phone, Mail } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Avatar, Banner, Btn, Card, Field, Input, KV, Pill, Screen, fmtDate, toast, useParam, ago } from "@/components/ui";
import { isActiveCase } from "@/lib/store/selectors";

/** Screen 113 – Staff Profile (personal info, role, account status) */
function Inner() {
  const { db, me, act, L } = useAdmin();
  const sid = useParam("id");
  const u = db.users.find((x) => x.id === sid && (x.role === "admin_staff" || x.role === "admin_owner"));
  const [email, setEmail] = useState(u?.email ?? "");
  if (!u) return <Screen title={L("Staff", "स्टाफ़")} back="/admin/staff/"><Banner tone="red">{L("Staff member not found", "स्टाफ़ सदस्य नहीं मिला")}</Banner></Screen>;
  const open = db.referrals.filter((r) => r.assignedTo === u.id && isActiveCase(r)).length;
  const done = db.referrals.filter((r) => r.assignedTo === u.id && r.completedAt).length;
  const owner = u.role === "admin_owner";
  return (
    <Screen title={u.name} back="/admin/staff/">
      <Card className="flex items-center gap-4"><Avatar name={u.name} size="lg" /><div><div className="text-lg font-bold">{u.name}</div><Pill tone={!u.active ? "gray" : owner ? "purple" : "blue"}>{owner ? "Owner" : `${u.preset ?? "custom"} · ${u.active ? L("Active", "सक्रिय") : L("Inactive", "निष्क्रिय")}`}</Pill></div></Card>
      <Card>
        <KV k={<span className="flex items-center gap-1"><Phone className="size-3" />{L("Mobile", "मोबाइल")}</span>} v={`+91 ${u.mobile}`} />
        <KV k={L("Joined", "जुड़े")} v={fmtDate(u.joinedAt)} />
        <KV k={L("Last active", "अंतिम सक्रिय")} v={u.lastActiveAt ? ago(u.lastActiveAt) : L("Never", "कभी नहीं")} />
        <KV k={L("Open cases", "खुले मामले")} v={open} />
        <KV k={L("Completed cases", "पूर्ण मामले")} v={done} />
      </Card>
      <Card className="space-y-2">
        <Field label={<span className="flex items-center gap-1"><Mail className="size-3" />Email</span>}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Btn variant="outline" block disabled={email === (u.email ?? "")} onClick={() => { act.updateUser(u.id, { email }, "email updated"); toast(L("Saved", "सहेजा")); }}>{L("Save", "सहेजें")}</Btn>
      </Card>
      {!owner ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="outline" icon={KeyRound} href={`/admin/staff/permissions/?id=${u.id}`} data-testid="edit-perms">{L("Permissions", "अनुमतियाँ")}</Btn>
            <Btn variant="outline" icon={Eye} href={`/admin/staff/preview/?id=${u.id}`}>{L("Preview access", "पहुँच देखें")}</Btn>
          </div>
          {u.id !== me.id ? (u.active
            ? <Btn variant="danger-outline" block onClick={() => { act.updateUser(u.id, { active: false }, "deactivated"); toast(L("Staff deactivated", "स्टाफ़ निष्क्रिय")); }} data-testid="staff-deactivate">{L("Deactivate account", "खाता निष्क्रिय करें")}</Btn>
            : <Btn block onClick={() => { act.updateUser(u.id, { active: true }, "reactivated"); toast(L("Staff reactivated", "स्टाफ़ सक्रिय")); }}>{L("Reactivate account", "खाता फिर सक्रिय करें")}</Btn>) : null}
          {open && u.active ? <p className="text-center text-xs text-muted">{L("Reassign open cases before deactivating.", "निष्क्रिय करने से पहले खुले मामले दोबारा असाइन करें।")}</p> : null}
        </>
      ) : <Banner tone="purple">{L("The owner has every permission.", "मालिक के पास सभी अनुमतियाँ हैं।")}</Banner>}
    </Screen>
  );
}

export default function StaffProfile() {
  return <Staff p="staff" what="staff profiles"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
