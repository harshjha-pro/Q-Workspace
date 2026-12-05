"use client";

import { useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Avatar, Btn, Empty, Field, Input, Modal, NoAccess, Pill, Screen, ago, toast } from "@/components/ui";
import { DEFAULT_SUB_PERMS } from "@/lib/store/seed";

/** Screen 51 – Sub-user Management (owner only) */
export default function SubUsers() {
  const { me, db, partner, act, L } = usePartner();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", mobile: "" });
  const [err, setErr] = useState<string | null>(null);
  if (me!.role !== "partner_owner") return <NoAccess what="manage sub-users" />;
  const subs = db.users.filter((u) => u.partnerId === partner.id && u.role === "partner_subuser").sort((a, b) => Number(b.active) - Number(a.active));
  const invite = () => {
    if (f.name.trim().length < 2) return setErr(L("Enter a name", "नाम दर्ज करें"));
    if (!/^[6-9]\d{9}$/.test(f.mobile)) return setErr(L("Enter a valid 10-digit mobile number", "मान्य 10 अंकों का मोबाइल नंबर दर्ज करें"));
    try {
      act.inviteUser({ name: f.name.trim(), mobile: f.mobile, role: "partner_subuser", partnerId: partner.id, subPerms: { ...DEFAULT_SUB_PERMS } });
      toast(L("Invitation sent by SMS", "SMS से निमंत्रण भेजा गया"));
      setOpen(false);
      setF({ name: "", mobile: "" });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
    }
  };
  return (
    <Screen title={L("Sub-users", "सब-यूज़र")} back="/partner/profile/" right={<button aria-label="Invite" onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-white/10"><UserPlus className="size-5" /></button>}>
      {subs.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {subs.map((u) => (
            <div key={u.id} className="flex items-center gap-3 px-4 py-3" data-testid={`sub-${u.mobile}`}>
              <Avatar name={u.name} tone={u.active ? "blue" : "gray"} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{u.name}</div>
                <div className="text-xs text-muted">+91 {u.mobile} · {u.lastActiveAt ? `${L("active", "सक्रिय")} ${ago(u.lastActiveAt)}` : L("invited", "आमंत्रित")}</div>
                <div className="mt-1 flex flex-wrap gap-1">{Object.entries(u.subPerms ?? {}).filter(([, v]) => v).map(([k]) => <span key={k} className="rounded bg-slate-100 px-1.5 text-[10px] text-muted">{k.replace("_", " ")}</span>)}</div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Pill tone={u.active ? "green" : "gray"}>{u.active ? L("Active", "सक्रिय") : L("Inactive", "निष्क्रिय")}</Pill>
                <Btn variant="ghost" className="min-h-8 px-2 text-xs" href={`/partner/profile/users/permissions/?id=${u.id}`}>{L("Edit", "बदलें")}</Btn>
              </div>
            </div>
          ))}
        </div>
      ) : <Empty icon={Users} title={L("No sub-users yet", "अभी कोई सब-यूज़र नहीं")} sub={L("Invite operators who work at your centre.", "अपने केंद्र के ऑपरेटरों को आमंत्रित करें।")} />}
      <Btn block icon={UserPlus} onClick={() => setOpen(true)} data-testid="invite-sub">{L("Invite sub-user", "सब-यूज़र आमंत्रित करें")}</Btn>
      <Modal open={open} onClose={() => setOpen(false)} title={L("Invite sub-user", "सब-यूज़र आमंत्रित करें")}>
        <div className="space-y-3">
          <Field label={L("Name", "नाम")} required><Input value={f.name} onChange={(e) => { setErr(null); setF({ ...f, name: e.target.value }); }} data-testid="sub-name" /></Field>
          <Field label={L("Mobile number", "मोबाइल नंबर")} required error={err}><Input inputMode="numeric" maxLength={10} value={f.mobile} onChange={(e) => { setErr(null); setF({ ...f, mobile: e.target.value.replace(/\D/g, "") }); }} data-testid="sub-mobile" /></Field>
          <p className="text-xs text-muted">{L("By default sub-users can create referrals, upload documents and view referrals. Earnings stay hidden unless you allow it.", "डिफ़ॉल्ट रूप से सब-यूज़र रेफ़रल बना, दस्तावेज़ अपलोड और रेफ़रल देख सकते हैं। कमाई तब तक छिपी रहती है जब तक आप अनुमति न दें।")}</p>
          <Btn block onClick={invite} data-testid="sub-send">{L("Send invite", "निमंत्रण भेजें")}</Btn>
        </div>
      </Modal>
    </Screen>
  );
}
