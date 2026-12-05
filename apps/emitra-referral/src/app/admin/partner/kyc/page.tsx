"use client";

import { Suspense, useState } from "react";
import { CheckCircle2, FileText, Upload, Eye } from "lucide-react";
import { Staff } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { SampleDoc } from "@/components/docs";
import { Banner, Btn, Card, KV, Modal, Pill, Screen, toast } from "@/components/ui";

/** Screen 74 – Partner KYC */
function Inner() {
  const { p, act, L } = useAdminPartner();
  const [view, setView] = useState<string | null>(null);
  if (!p) return <PartnerNotFound />;
  const all = p.kyc.every((k) => k.status === "verified");
  return (
    <Screen title="KYC" back={`/admin/partner/?id=${p.id}`} sub={p.centreName}>
      <Card>
        <KV k={L("Owner name", "मालिक का नाम")} v={p.ownerName} />
        <KV k={L("Mobile (verified by OTP)", "मोबाइल (OTP सत्यापित)")} v={`+91 ${p.ownerMobile}`} />
        <KV k={L("Centre", "केंद्र")} v={p.centreName} />
        <KV k={L("Address", "पता")} v={<span className="text-right">{p.address}</span>} />
      </Card>
      {all ? <Banner tone="green" icon={CheckCircle2}>{L("All KYC documents verified", "सभी KYC दस्तावेज़ सत्यापित")}</Banner> : null}
      <div className="card divide-y divide-line overflow-hidden p-0">
        {p.kyc.map((k) => (
          <div key={k.key} className="flex items-center gap-3 px-4 py-3" data-testid={`kyc-${k.key}`}>
            <FileText className="size-5 text-blue" />
            <div className="flex-1"><div className="text-sm font-semibold">{k.name}</div><Pill tone={k.status === "verified" ? "green" : k.status === "uploaded" ? "blue" : "orange"}>{k.status === "verified" ? L("Verified", "सत्यापित") : k.status === "uploaded" ? L("To verify", "सत्यापन करें") : L("Pending", "लंबित")}</Pill></div>
            {k.status !== "pending" ? <button aria-label={`View ${k.name}`} className="rounded-full p-2 text-blue" onClick={() => { act.logDocAccess(`kyc:${p.id}:${k.key}`, "doc.view"); setView(k.name); }}><Eye className="size-4" /></button> : null}
            {k.status === "uploaded" ? <Btn className="min-h-9 px-3 text-xs" onClick={() => { act.updatePartner(p.id, (x) => { x.kyc.find((y) => y.key === k.key)!.status = "verified"; }, `${k.name} verified`); toast(L("Verified", "सत्यापित")); }}>{L("Verify", "सत्यापित करें")}</Btn> : null}
            {k.status === "pending" ? <Btn variant="outline" className="min-h-9 px-3 text-xs" icon={Upload} onClick={() => { act.updatePartner(p.id, (x) => { x.kyc.find((y) => y.key === k.key)!.status = "uploaded"; }, `${k.name} received`); toast(L("Marked as received", "प्राप्त चिह्नित")); }}>{L("Received", "प्राप्त")}</Btn> : null}
            {k.status === "verified" ? <button className="text-xs text-muted underline" onClick={() => act.updatePartner(p.id, (x) => { x.kyc.find((y) => y.key === k.key)!.status = "uploaded"; }, `${k.name} verification revoked`)}>{L("Undo", "वापस")}</button> : null}
          </div>
        ))}
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title={view ?? ""}><SampleDoc name={view ?? ""} /><p className="mt-2 text-center text-xs text-muted">{L("This view is logged.", "यह देखना लॉग किया गया है।")}</p></Modal>
    </Screen>
  );
}

export default function Kyc() {
  return <Staff p="partners" what="partner KYC"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
