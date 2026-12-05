"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, Info } from "lucide-react";
import { usePartner, StatusPill } from "@/components/partner";
import { Btn, Screen, useParam } from "@/components/ui";
import { useDraft, stepUrl } from "@/components/wizard";

/** Screen 128 – Duplicate Referral Warning */
export default function Duplicate() {
  const { db, L, svc, svcName } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  const pid_ = useParam("ref");
  const r = db.referrals.find((x) => x.id === pid_);
  if (!draft || !r) return null;
  return (
    <Screen title={L("New Referral", "नया रेफ़रल")} back>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
        <AlertTriangle className="mx-auto size-10 text-amber-500" />
        <h1 className="mt-2 text-xl font-bold">{L("Possible duplicate found", "संभावित डुप्लीकेट मिला")}</h1>
        <p className="text-sm">{L("A similar referral already exists:", "एक समान रेफ़रल पहले से मौजूद है:")}</p>
        <div className="card mt-4 p-4 text-left">
          <div className="text-xl font-bold text-blue">{r.id}</div>
          <div className="font-semibold">{r.customer.name}</div>
          <div className="text-sm">{r.lines.map((l) => svcName(svc(l.serviceId))).join(", ")}</div>
          <div className="mt-1"><StatusPill status={r.status} /></div>
          <div className="mt-3 border-t border-line pt-2 text-xs text-muted">{L("Vehicle Number", "वाहन नंबर")}</div>
          <div className="font-bold">{r.vehicleNo}</div>
        </div>
      </div>
      <Btn block href={`/partner/referral/?id=${r.id}`}>{L("View existing referral", "मौजूदा रेफ़रल देखें")}</Btn>
      <Btn block variant="outline" onClick={() => { update((d) => { d.duplicateAcknowledged = r.id; }); router.replace(stepUrl("details", id)); }}>{L("Continue as new referral", "नए रेफ़रल के रूप में जारी रखें")}</Btn>
      <p className="flex items-center justify-center gap-2 text-center text-xs text-muted"><Info className="size-4" />{L("Check the existing case before creating another referral.", "दूसरा रेफ़रल बनाने से पहले मौजूदा मामला जाँचें।")}</p>
    </Screen>
  );
}
