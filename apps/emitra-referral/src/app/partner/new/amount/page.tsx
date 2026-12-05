"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Banner, Btn, Card, Field, Input, KV, inr } from "@/components/ui";
import { useDraft, WizardScreen, stepUrl } from "@/components/wizard";
import { rateFor } from "@/lib/store/selectors";
import { commissionOn } from "@/lib/commission";

/** Screen 20 – Amount Collection */
export default function Amount() {
  const { db, partner, L, svc, svcName } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  const [val, setVal] = useState("");
  const lines = (draft?.serviceIds ?? []).map((sid) => {
    const s = svc(sid)!;
    const { rate } = rateFor(db, partner.id, s);
    return { s, rate, comm: commissionOn(s.serviceFee, rate) };
  });
  const fee = lines.reduce((a, l) => a + l.s.serviceFee, 0);
  const govt = lines.reduce((a, l) => a + l.s.govtFee, 0);
  const comm = lines.reduce((a, l) => a + l.comm, 0);
  const total = fee + govt;
  useEffect(() => {
    if (draft) setVal(String((draft.amountCollected ?? total) / 100));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.id]);
  if (!draft) return <WizardScreen title="" step={4} draft={draft}>{null}</WizardScreen>;
  const collected = Math.round(Number(val || 0) * 100);
  const err = !val || isNaN(Number(val)) ? L("Enter amount collected", "प्राप्त राशि दर्ज करें") : collected < govt ? L("Amount must cover at least the government fee", "राशि कम से कम सरकारी शुल्क जितनी होनी चाहिए") : null;
  return (
    <WizardScreen title={L("Amount Summary", "राशि सारांश")} step={4} draft={draft}
      footer={<Btn block disabled={!!err} onClick={() => { update((d) => { d.amountCollected = collected; }); router.push(stepUrl("consent", id)); }} data-testid="amount-continue">{L("Confirm", "पुष्टि करें")} →</Btn>}>
      <Field label={L("Amount collected from customer (₹)", "ग्राहक से प्राप्त राशि (₹)")} required error={err} hint={`${L("Expected", "अपेक्षित")}: ${inr(total)}`}>
        <Input inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value.replace(/[^\d.]/g, ""))} data-testid="amount-input" />
      </Field>
      <Card>
        {lines.map((l) => (
          <div key={l.s.id} className="mb-2 border-b border-line pb-2 text-xs text-muted last:mb-0">
            <b className="text-ink">{svcName(l.s)}</b> – {L("fee", "शुल्क")} {inr(l.s.serviceFee)} · {L("govt", "सरकारी")} {inr(l.s.govtFee)} · {l.rate}%
          </div>
        ))}
        <KV k={L("Service Fee", "सेवा शुल्क")} v={inr(fee)} />
        <KV k={L("Govt. Fee", "सरकारी शुल्क")} v={inr(govt)} />
        <KV k={L("Amount collected", "प्राप्त राशि")} v={inr(collected)} strong />
        <KV k={`${L("Commission", "कमीशन")} (${lines.length === 1 ? `${lines[0].rate}%` : L("mixed", "मिश्रित")})`} v={`− ${inr(comm)}`} tone="green" />
        <div className="mt-2 flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 font-bold"><span>{L("To Remit", "जमा करनी है")}</span><span data-testid="to-remit">{inr(collected - comm)}</span></div>
      </Card>
      {collected !== total && !err ? <Banner tone="orange" icon={Info}>{L("Collected amount differs from the standard fee. Please make sure it is correct.", "प्राप्त राशि मानक शुल्क से अलग है। कृपया सुनिश्चित करें कि यह सही है।")}</Banner> : null}
      <Banner tone="blue" icon={Info}>{L("You keep your commission and remit the balance in the weekly statement. Commission is on the service fee only.", "आप अपना कमीशन रखते हैं और शेष राशि साप्ताहिक स्टेटमेंट में जमा करते हैं। कमीशन केवल सेवा शुल्क पर है।")}</Banner>
    </WizardScreen>
  );
}
