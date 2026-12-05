"use client";

import Link from "next/link";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Avatar, Btn, Field, Input, Modal, Pill, Screen, Select, ago, toast } from "@/components/ui";
import { PRESETS } from "@/lib/store/seed";

/** Screen 112 – Staff Management (invite by mobile, role, last active) */
export default function StaffList() {
  const { db, act, L } = useAdmin();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", mobile: "", preset: "processor" as "processor" | "accounts" | "manager" });
  const [err, setErr] = useState<string | null>(null);
  const list = db.users.filter((u) => u.role === "admin_owner" || u.role === "admin_staff").sort((a, b) => Number(b.active) - Number(a.active) || b.lastActiveAt - a.lastActiveAt);
  const invite = () => {
    if (f.name.trim().length < 2) return setErr(L("Enter a name", "नाम दर्ज करें"));
    if (!/^[6-9]\d{9}$/.test(f.mobile)) return setErr(L("Enter a valid 10-digit mobile", "मान्य 10 अंकों का मोबाइल दर्ज करें"));
    try {
      act.inviteUser({ name: f.name.trim(), mobile: f.mobile, role: "admin_staff", preset: f.preset, staffPerms: { ...PRESETS[f.preset] } });
      toast(L("Invitation sent by SMS", "SMS से निमंत्रण भेजा"));
      setOpen(false); setF({ name: "", mobile: "", preset: "processor" });
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
  };
  return (
    <Staff p="staff" what="staff management">
      <Screen title={L("Staff", "स्टाफ़")} back="/admin/more/" right={<button aria-label="Invite staff" onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-white/10"><UserPlus className="size-5" /></button>}>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {list.map((u) => (
            <Link key={u.id} href={`/admin/staff/profile/?id=${u.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid={`staff-${u.mobile}`}>
              <Avatar name={u.name} tone={u.active ? "blue" : "gray"} />
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{u.name}</div><div className="text-xs text-muted">+91 {u.mobile} · {u.lastActiveAt ? `${L("active", "सक्रिय")} ${ago(u.lastActiveAt)}` : L("invited", "आमंत्रित")}</div></div>
              <Pill tone={!u.active ? "gray" : u.role === "admin_owner" ? "purple" : "blue"}>{!u.active ? L("Inactive", "निष्क्रिय") : u.role === "admin_owner" ? L("Owner", "मालिक") : (u.preset ?? "custom")}</Pill>
            </Link>
          ))}
        </div>
        <Btn block icon={UserPlus} onClick={() => setOpen(true)} data-testid="invite-staff">{L("Invite staff", "स्टाफ़ आमंत्रित करें")}</Btn>
        <Btn variant="ghost" block href="/admin/staff/presets/">{L("Role presets", "भूमिका प्रीसेट")} ›</Btn>
        <Modal open={open} onClose={() => setOpen(false)} title={L("Invite staff", "स्टाफ़ आमंत्रित करें")}>
          <div className="space-y-3">
            <Field label={L("Name", "नाम")} required><Input value={f.name} onChange={(e) => { setErr(null); setF({ ...f, name: e.target.value }); }} data-testid="staff-name" /></Field>
            <Field label={L("Mobile number", "मोबाइल नंबर")} required error={err}><Input inputMode="numeric" maxLength={10} value={f.mobile} onChange={(e) => { setErr(null); setF({ ...f, mobile: e.target.value.replace(/\D/g, "") }); }} data-testid="staff-mobile" /></Field>
            <Field label={L("Role", "भूमिका")}><Select value={f.preset} onChange={(e) => setF({ ...f, preset: e.target.value as typeof f.preset })} options={[{ value: "processor", label: "Processor" }, { value: "accounts", label: "Accounts" }, { value: "manager", label: "Manager" }]} /></Field>
            <Btn block onClick={invite} data-testid="staff-send">{L("Send invite", "निमंत्रण भेजें")}</Btn>
          </div>
        </Modal>
      </Screen>
    </Staff>
  );
}
