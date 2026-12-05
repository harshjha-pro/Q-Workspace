"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { Avatar, Btn, Field, Screen, TextArea, toast } from "@/components/ui";
import { isActiveCase } from "@/lib/store/selectors";

/** Screen 67 – Assign Staff */
function Inner() {
  const { db, r, me, act, staff, L } = useAdminReferral();
  const router = useRouter();
  const [to, setTo] = useState<string>(r?.assignedTo ?? "");
  const [note, setNote] = useState("");
  if (!r) return <RefNotFound />;
  const eligible = staff.filter((s) => s.role === "admin_owner" || s.staffPerms?.referrals);
  const load = (id: string) => db.referrals.filter((x) => x.assignedTo === id && isActiveCase(x)).length;
  return (
    <Screen title={L("Assign Staff", "स्टाफ़ असाइन करें")} back={`/admin/referral/?id=${r.id}`} sub={r.id}
      footer={<Btn block disabled={!to || to === r.assignedTo} onClick={() => { act.assign([r.id], to, note.trim()); toast(L("Assigned", "असाइन किया")); router.replace(`/admin/referral/?id=${r.id}`); }} data-testid="assign-save">{L("Assign", "असाइन करें")}</Btn>}>
      <div className="card divide-y divide-line overflow-hidden p-0" role="radiogroup">
        {eligible.map((s) => (
          <button key={s.id} role="radio" aria-checked={to === s.id} onClick={() => setTo(s.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${to === s.id ? "bg-sky" : ""}`} data-testid={`assign-${s.id}`}>
            <Avatar name={s.name} />
            <span className="flex-1"><span className="block text-sm font-semibold">{s.name}{s.id === me.id ? ` (${L("me", "मैं")})` : ""}</span><span className="block text-xs text-muted">{s.role === "admin_owner" ? "Owner" : (s.preset ?? "custom")} · {load(s.id)} {L("open cases", "खुले मामले")}</span></span>
            {r.assignedTo === s.id ? <span className="text-xs font-semibold text-blue">{L("Current", "वर्तमान")}</span> : null}
          </button>
        ))}
      </div>
      <Field label={L("Note (optional)", "नोट (वैकल्पिक)")}><TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Screen>
  );
}

export default function Assign() {
  return <Staff p="referrals" what="assignment"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
