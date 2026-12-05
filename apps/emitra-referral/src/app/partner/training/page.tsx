"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, CheckCircle2, ShieldCheck, ListChecks } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Banner, Btn, Card, Screen, useParam } from "@/components/ui";

/** Screen 130 – Training Mode: practise the full workflow without creating a real referral. */
function Inner() {
  const { db, partner, act, L } = usePartner();
  const router = useRouter();
  const done = useParam("done") === "1";
  const existing = db.drafts.find((d) => d.partnerId === partner.id && d.training);
  const start = () => {
    if (existing) act.deleteDraft(existing.id);
    const id = act.createDraft(partner.id, true);
    act.updateDraft(id, (d) => { d.customer = { name: "Demo Customer", mobile: "9999999999" }; d.vehicleNo = "RJ14 XX 0001"; });
    router.push(`/partner/new/?d=${id}`);
  };
  if (done)
    return (
      <Screen title={L("Training Mode", "प्रशिक्षण मोड")} back="/partner/">
        <div className="flex flex-col items-center pt-6 text-center">
          <CheckCircle2 className="size-20 text-green" />
          <h1 className="mt-3 text-2xl font-bold">{L("Training complete!", "प्रशिक्षण पूरा!")}</h1>
          <p className="mt-1 text-sm text-muted">{L("You practised the full referral workflow. No real referral was created and nothing was sent to the admin.", "आपने पूरा रेफ़रल प्रोसेस अभ्यास किया। कोई असली रेफ़रल नहीं बना और एडमिन को कुछ नहीं भेजा गया।")}</p>
        </div>
        <Btn block href="/partner/new/">{L("Create a real referral", "असली रेफ़रल बनाएँ")}</Btn>
        <Btn variant="outline" block onClick={start}>{L("Practise again", "फिर अभ्यास करें")}</Btn>
      </Screen>
    );
  return (
    <Screen title={L("Training Mode", "प्रशिक्षण मोड")} back>
      <Card className="bg-amber-50 text-center">
        <GraduationCap className="mx-auto size-12 text-amber-600" />
        <h1 className="mt-2 text-xl font-bold">{L("Practise safely", "सुरक्षित अभ्यास करें")}</h1>
        <p className="mt-1 text-sm text-muted">{L("Walk through a sample referral with demo data. Screens are marked DEMO.", "डेमो डेटा के साथ एक नमूना रेफ़रल बनाएँ। स्क्रीन पर DEMO लिखा रहेगा।")}</p>
      </Card>
      <Card className="space-y-3 text-sm">
        <div className="flex gap-2"><ListChecks className="size-5 shrink-0 text-blue" />{L("All 7 steps: services, customer, details, documents, amount, consent, review", "सभी 7 चरण: सेवा, ग्राहक, जानकारी, दस्तावेज़, राशि, सहमति, समीक्षा")}</div>
        <div className="flex gap-2"><ShieldCheck className="size-5 shrink-0 text-green" />{L("Nothing is submitted, no commission or statement is affected", "कुछ भी जमा नहीं होता, कमीशन या स्टेटमेंट पर कोई असर नहीं")}</div>
        <div className="flex gap-2"><GraduationCap className="size-5 shrink-0 text-amber-600" />{L("Use sample documents instead of real photos", "असली फ़ोटो की जगह नमूना दस्तावेज़ उपयोग करें")}</div>
      </Card>
      {existing ? <Banner tone="blue">{L("You have a training session in progress.", "आपका एक प्रशिक्षण सत्र जारी है।")}</Banner> : null}
      {existing ? <Btn variant="outline" block href={`/partner/new/?d=${existing.id}`}>{L("Continue training", "प्रशिक्षण जारी रखें")}</Btn> : null}
      <Btn block icon={GraduationCap} onClick={start} data-testid="start-training">{L("Start sample referral", "नमूना रेफ़रल शुरू करें")}</Btn>
    </Screen>
  );
}

export default function Training() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
