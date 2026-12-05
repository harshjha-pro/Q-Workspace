"use client";

import { Suspense, useState } from "react";
import { Inbox, FileText, Store, Wallet, BarChart3, UserCog, Settings } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { PERM_INFO } from "@/components/admin-staff";
import { Banner, Btn, Card, Chips, Screen, Toggle, toast, useParam } from "@/components/ui";
import { PRESETS } from "@/lib/store/seed";
import { STAFF_PERMS, type StaffPerm, type User } from "@/lib/store/types";

const ICON: Record<StaffPerm, typeof Inbox> = { referrals: Inbox, documents: FileText, partners: Store, settlements: Wallet, analytics: BarChart3, staff: UserCog, settings: Settings };

/** Screen 114 – Staff Permissions (seven groups with individual toggles) */
function Inner() {
  const { db, act, L } = useAdmin();
  const sid = useParam("id");
  const u = db.users.find((x) => x.id === sid && x.role === "admin_staff");
  const [perms, setPerms] = useState<Record<StaffPerm, boolean> | null>(u?.staffPerms ?? null);
  const [preset, setPreset] = useState<NonNullable<User["preset"]>>(u?.preset ?? "custom");
  if (!u || !perms) return <Screen title={L("Permissions", "अनुमतियाँ")} back="/admin/staff/"><Banner tone="red">{L("Staff member not found", "स्टाफ़ सदस्य नहीं मिला")}</Banner></Screen>;
  const apply = (p: typeof preset) => { setPreset(p); if (p !== "custom") setPerms({ ...PRESETS[p] }); };
  const dirty = JSON.stringify(perms) !== JSON.stringify(u.staffPerms) || preset !== u.preset;
  return (
    <Screen title={L("Permissions", "अनुमतियाँ")} back={`/admin/staff/profile/?id=${u.id}`} sub={u.name}
      footer={<Btn block disabled={!dirty} onClick={() => { act.updateUser(u.id, { staffPerms: perms, preset }, `permissions → ${preset} (${STAFF_PERMS.filter((k) => perms[k]).join(", ")})`); toast(L("Permissions saved", "अनुमतियाँ सहेजी")); }} data-testid="perms-save">{L("Save permissions", "अनुमतियाँ सहेजें")}</Btn>}>
      <Chips value={preset} onChange={apply} options={[{ value: "processor", label: "Processor" }, { value: "accounts", label: "Accounts" }, { value: "manager", label: "Manager" }, { value: "custom", label: L("Custom", "कस्टम") }]} />
      <Card className="px-4 py-1">
        {STAFF_PERMS.map((k) => (
          <Toggle key={k} icon={ICON[k]} label={L(PERM_INFO[k].en, PERM_INFO[k].hi)} sub={PERM_INFO[k].manage} checked={perms[k]} onChange={(v) => { setPerms({ ...perms, [k]: v }); setPreset("custom"); }} />
        ))}
      </Card>
      <Btn variant="ghost" block href={`/admin/staff/preview/?id=${u.id}`}>{L("Preview what they can access", "देखें कि वे क्या देख सकते हैं")} ›</Btn>
    </Screen>
  );
}

export default function Perms() {
  return <Staff p="staff" what="staff permissions"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
