"use client";

import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Card, Chips } from "@/components/ui";
import { useDraft, WizardScreen, stepUrl } from "@/components/wizard";

export const CONSENT = {
  en: "I, the customer, agree to share my documents and personal details with the eMitra centre and its processing partner only for this RTO application. I confirm the details given are correct.",
  hi: "मैं, ग्राहक, केवल इस आरटीओ आवेदन के लिए अपने दस्तावेज़ और व्यक्तिगत विवरण ई-मित्र केंद्र और उसके प्रोसेसिंग पार्टनर के साथ साझा करने के लिए सहमत हूँ। मैं पुष्टि करता/करती हूँ कि दिए गए विवरण सही हैं।",
};

/** Screen 21 – Customer Consent */
export default function Consent() {
  const { L } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  if (!draft) return <WizardScreen title="" step={5} draft={draft}>{null}</WizardScreen>;
  return (
    <WizardScreen title={L("Customer Consent", "ग्राहक सहमति")} step={5} draft={draft}
      footer={<Btn block disabled={!draft.consent} onClick={() => router.push(stepUrl("review", id))} data-testid="consent-continue">{L("Continue", "आगे बढ़ें")} →</Btn>}>
      <Chips value={draft.consentLang} onChange={(v) => update((d) => { d.consentLang = v; })} options={[{ value: "hi", label: "हिंदी" }, { value: "en", label: "English" }]} />
      <Card className="bg-sky">
        <ShieldCheck className="size-8 text-navy" />
        <p className="mt-2 text-[15px] leading-relaxed" lang={draft.consentLang}>{CONSENT[draft.consentLang]}</p>
        <p className="mt-2 text-xs text-muted">{L("Read this to the customer before submitting.", "जमा करने से पहले ग्राहक को यह पढ़कर सुनाएँ।")}</p>
      </Card>
      <label className="card flex items-start gap-3 p-4">
        <input type="checkbox" checked={draft.consent} onChange={(e) => update((d) => { d.consent = e.target.checked; })} className="mt-0.5 size-5 accent-green" data-testid="consent-check" />
        <span className="text-sm">{L("I confirm the details are correct and the customer has given consent.", "मैं पुष्टि करता/करती हूँ कि विवरण सही हैं और ग्राहक ने सहमति दी है।")}</span>
      </label>
      <p className="text-xs text-muted">{L("A consent record (time and language) is saved with the referral.", "सहमति रिकॉर्ड (समय और भाषा) रेफ़रल के साथ सहेजा जाता है।")}</p>
    </WizardScreen>
  );
}
