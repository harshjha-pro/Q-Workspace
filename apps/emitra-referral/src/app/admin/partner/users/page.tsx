"use client";

import { Suspense } from "react";
import { Check, X } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { Avatar, Pill, Screen, ago } from "@/components/ui";
import { SUB_PERMS } from "@/lib/store/types";

/** Screen 78 – Partner Sub-users (operators and their permissions, read-only) */
function Inner() {
  const { db, p, L } = useAdminPartner();
  if (!p) return <PartnerNotFound />;
  const users = db.users.filter((u) => u.partnerId === p.id).sort((a, b) => (a.role === "partner_owner" ? -1 : b.role === "partner_owner" ? 1 : 0));
  return (
    <Screen title={L("Partner Users", "पार्टनर यूज़र")} back={`/admin/partner/?id=${p.id}`} sub={p.centreName}>
      {users.map((u) => (
        <div key={u.id} className="card p-4">
          <div className="flex items-center gap-3">
            <Avatar name={u.name} tone={u.active ? "blue" : "gray"} />
            <div className="flex-1"><div className="font-semibold">{u.name}</div><div className="text-xs text-muted">+91 {u.mobile} · {u.lastActiveAt ? `${L("active", "सक्रिय")} ${ago(u.lastActiveAt)}` : L("never logged in", "कभी लॉगिन नहीं")}</div></div>
            <Pill tone={u.role === "partner_owner" ? "purple" : u.active ? "green" : "gray"}>{u.role === "partner_owner" ? L("Owner", "मालिक") : u.active ? L("Operator", "ऑपरेटर") : L("Inactive", "निष्क्रिय")}</Pill>
          </div>
          {u.role === "partner_subuser" ? (
            <ul className="mt-3 grid grid-cols-2 gap-1 text-xs">
              {SUB_PERMS.map((k) => <li key={k} className="flex items-center gap-1">{u.subPerms?.[k] ? <Check className="size-3.5 text-green" /> : <X className="size-3.5 text-muted" />}<span className={u.subPerms?.[k] ? "" : "text-muted"}>{k.replace("_", " ")}</span></li>)}
            </ul>
          ) : <div className="mt-2 text-xs text-muted">{L("Full access to this centre", "इस केंद्र की पूरी पहुँच")}</div>}
        </div>
      ))}
      <p className="text-center text-xs text-muted">{L("Sub-users are managed by the centre owner in the partner app.", "सब-यूज़र को केंद्र मालिक पार्टनर ऐप में प्रबंधित करते हैं।")}</p>
    </Screen>
  );
}

export default function PartnerUsers() {
  return <Staff p="partners" what="partner users"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
