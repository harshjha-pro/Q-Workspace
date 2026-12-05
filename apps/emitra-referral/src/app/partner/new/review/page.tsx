"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Pencil, User, Car, FileText, Lock, WifiOff } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Banner, Btn, Card, KV, inr, toast } from "@/components/ui";
import { useDraft, WizardScreen, stepUrl, draftProgress } from "@/components/wizard";
import { rateFor } from "@/lib/store/selectors";
import { commissionOn } from "@/lib/commission";
import { useOnline } from "@/components/shell";

/** Screen 22 – Review Referral */
export default function Review() {
  const { db, partner, act, L, svc, svcName } = usePartner();
  const { draft, id } = useDraft();
  const router = useRouter();
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  if (!draft) return <WizardScreen title="" step={6} draft={draft}>{null}</WizardScreen>;
  const prog = draftProgress(db, draft);
  const lines = draft.serviceIds.map((sid) => { const s = svc(sid)!; const { rate } = rateFor(db, partner.id, s); return { s, rate, comm: commissionOn(s.serviceFee, rate) }; });
  const fee = lines.reduce((a, l) => a + l.s.serviceFee, 0), govt = lines.reduce((a, l) => a + l.s.govtFee, 0), comm = lines.reduce((a, l) => a + l.comm, 0);
  const uploading = draft.docs.some((d) => d.state !== "uploaded");
  const Edit = ({ step }: { step: Parameters<typeof stepUrl>[0] }) => <Link href={stepUrl(step, id)} className="flex items-center gap-1 text-xs font-semibold text-blue"><Pencil className="size-3" />{L("Edit", "बदलें")}</Link>;
  const submit = () => {
    if (draft.training) {
      act.deleteDraft(draft.id);
      router.replace("/partner/training/?done=1");
      return;
    }
    setBusy(true);
    try {
      const refId = act.submitDraft(draft.id);
      router.replace(`/partner/new/submitted/?id=${refId}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not submit", "error");
      setBusy(false);
    }
  };
  return (
    <WizardScreen title={L("Review & Submit", "समीक्षा करें और जमा करें")} step={6} draft={draft}
      footer={<Btn block disabled={busy || prog.pct < 100 || (!online && !draft.training) || uploading} onClick={submit} data-testid="submit-referral">{draft.training ? L("Finish training", "प्रशिक्षण समाप्त करें") : L("Submit Referral", "रेफ़रल जमा करें")}</Btn>}>
      {prog.pct < 100 ? <Banner tone="orange">{L("Incomplete:", "अधूरा:")} {prog.next}</Banner> : null}
      {!online ? <Banner tone="orange" icon={WifiOff}>{L("You're offline. The referral is saved as a draft – submit when you're back online.", "आप ऑफ़लाइन हैं। रेफ़रल ड्राफ़्ट में सहेजा है – ऑनलाइन होने पर जमा करें।")}</Banner> : null}
      {uploading ? <Banner tone="blue">{L("Waiting for documents to finish uploading…", "दस्तावेज़ अपलोड पूरे होने की प्रतीक्षा…")}</Banner> : null}
      <Card>
        <div className="mb-2 flex justify-between"><b>{L("Customer & Service", "ग्राहक और सेवा")}</b><Edit step="customer" /></div>
        <div className="flex items-center gap-2 text-sm"><User className="size-4 text-blue" />{draft.customer.name} · +91 {draft.customer.mobile}</div>
        <div className="mt-1 flex items-center gap-2 text-sm"><Car className="size-4 text-blue" />{draft.vehicleNo || "—"}</div>
        <div className="mt-2 flex justify-between text-sm"><span>{lines.map((l) => svcName(l.s)).join(", ")}</span><Edit step="services" /></div>
        {lines.map((l) => Object.entries(draft.info[l.s.id] ?? {}).filter(([, v]) => v).map(([k, v]) => <div key={l.s.id + k} className="text-xs text-muted">{l.s.fields.find((f) => f.key === k)?.label ?? k}: {v}</div>))}
      </Card>
      <Card>
        <div className="mb-2 flex justify-between"><b>{L("Documents", "दस्तावेज़")}</b><Edit step="documents" /></div>
        {draft.docs.map((d) => <div key={d.id} className="flex items-center gap-2 py-0.5 text-sm"><CheckCircle2 className="size-4 text-green" />{d.reqName} <span className="text-xs text-muted">({d.fileName})</span></div>)}
        {!draft.docs.length ? <div className="flex items-center gap-2 text-sm text-muted"><FileText className="size-4" />—</div> : null}
      </Card>
      <Card>
        <div className="mb-1 flex justify-between"><b>{L("Fee Breakdown", "शुल्क विवरण")}</b><Edit step="amount" /></div>
        <KV k={L("Service Fee", "सेवा शुल्क")} v={inr(fee)} />
        <KV k={L("Government Fee", "सरकारी शुल्क")} v={inr(govt)} />
        <KV k={`${L("Commission", "कमीशन")} (${lines.map((l) => `${l.rate}%`).join(" / ")})`} v={inr(comm)} tone="green" />
        <KV k={L("Amount Collected", "प्राप्त राशि")} v={inr(draft.amountCollected ?? 0)} strong />
        <KV k={L("Amount to remit", "जमा करनी राशि")} v={inr((draft.amountCollected ?? 0) - comm)} strong />
        <div className="mt-2 flex items-center gap-2 text-xs text-muted"><Lock className="size-3.5" />{L("Commission rate is locked when you submit.", "जमा करने पर कमीशन दर लॉक हो जाती है।")}</div>
      </Card>
      <Card className="text-sm"><b>{L("Consent", "सहमति")}</b>: {draft.consent ? `✓ ${draft.consentLang === "hi" ? "हिंदी" : "English"}` : "—"} <Link href={stepUrl("consent", id)} className="ml-2 text-xs font-semibold text-blue">{L("Edit", "बदलें")}</Link></Card>
    </WizardScreen>
  );
}
