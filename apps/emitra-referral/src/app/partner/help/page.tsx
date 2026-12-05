"use client";

import { useState } from "react";
import { PlayCircle, MessageCircle, Phone, Mail, Clock, ChevronDown, GraduationCap } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Card, Modal, SectionTitle, Screen } from "@/components/ui";

const VIDEOS = [
  { id: "new", en: "How to create a referral", hi: "रेफ़रल कैसे बनाएँ", min: "3:20", steps: ["नया (+) बटन दबाएँ और सेवा चुनें", "ग्राहक का मोबाइल और नाम भरें", "वाहन नंबर और ज़रूरी जानकारी भरें", "दस्तावेज़ की फ़ोटो लें – किनारे अपने आप कटते हैं", "ग्राहक से ली गई राशि भरें", "ग्राहक की सहमति लें और जमा करें"] },
  { id: "docs", en: "Taking good document photos", hi: "दस्तावेज़ की अच्छी फ़ोटो लेना", min: "2:05", steps: ["दस्तावेज़ को समतल जगह पर रखें", "पर्याप्त रोशनी रखें, फ़्लैश से बचें", "चारों कोने फ़्रेम में रखें", "धुंधली फ़ोटो दोबारा लें", "कई पेज हों तो '+ पेज जोड़ें' दबाएँ"] },
  { id: "pay", en: "Paying your weekly statement", hi: "साप्ताहिक स्टेटमेंट का भुगतान", min: "2:40", steps: ["हर सोमवार नया स्टेटमेंट बनता है", "पैसा → स्टेटमेंट देखें", "UPI से भुगतान करें या QR स्कैन करें", "UTR नंबर डालकर 'मैंने भुगतान कर दिया' दबाएँ", "एडमिन सत्यापन के बाद स्थिति 'सेटल' होगी"] },
  { id: "track", en: "Sharing status with customers", hi: "ग्राहक को स्थिति भेजना", min: "1:30", steps: ["रेफ़रल खोलें", "'ग्राहक को भेजें' दबाएँ", "WhatsApp पर ट्रैकिंग लिंक भेजें – ग्राहक बिना लॉगिन स्थिति देख सकता है"] },
];

const FAQ = [
  { q: "How is my commission calculated?", qh: "मेरा कमीशन कैसे निकलता है?", a: "Commission is a percentage of the service fee only (default 20%). Government fees are never included. The rate is locked when you submit the referral and confirmed when the case is completed.", ah: "कमीशन केवल सेवा शुल्क का प्रतिशत है (डिफ़ॉल्ट 20%)। सरकारी शुल्क कभी शामिल नहीं। दर जमा करते समय लॉक होती है और मामला पूरा होने पर पुष्ट होती है।" },
  { q: "When do I need to pay?", qh: "मुझे भुगतान कब करना है?", a: "Statements cover Monday–Sunday and are generated every Monday. Please pay within the grace period (3 days by default) to avoid an overdue flag.", ah: "स्टेटमेंट सोमवार–रविवार का होता है और हर सोमवार बनता है। बकाया से बचने के लिए छूट अवधि (डिफ़ॉल्ट 3 दिन) में भुगतान करें।" },
  { q: "How long can I see customer documents?", qh: "मैं ग्राहक के दस्तावेज़ कब तक देख सकता हूँ?", a: "For 90 days after a referral is completed. After that documents are archived; you can request access and the admin will review it.", ah: "रेफ़रल पूरा होने के 90 दिन तक। उसके बाद दस्तावेज़ आर्काइव हो जाते हैं; आप एक्सेस का अनुरोध कर सकते हैं।" },
  { q: "What if I have no internet?", qh: "अगर इंटरनेट नहीं है तो?", a: "Keep working. Drafts and photos are saved on your phone and upload automatically when you are back online. See Profile → Offline & Outbox.", ah: "काम जारी रखें। ड्राफ़्ट और फ़ोटो फ़ोन पर सहेजे जाते हैं और इंटरनेट आने पर अपने आप अपलोड होते हैं।" },
];

/** Screen 57 – Help & Support */
export default function Help() {
  const { db, L } = usePartner();
  const [video, setVideo] = useState<(typeof VIDEOS)[number] | null>(null);
  const [step, setStep] = useState(0);
  const [faq, setFaq] = useState<number | null>(null);
  const st = db.settings;
  return (
    <Screen title={L("Help & Support", "सहायता")} back>
      <SectionTitle>{L("Help videos (Hindi)", "सहायता वीडियो (हिंदी)")}</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {VIDEOS.map((v) => (
          <button key={v.id} onClick={() => { setVideo(v); setStep(0); }} className="card p-3 text-left">
            <div className="flex aspect-video items-center justify-center rounded-lg bg-navy text-white"><PlayCircle className="size-10" /></div>
            <div className="mt-2 text-sm font-semibold">{v.hi}</div>
            <div className="text-xs text-muted">{v.en} · {v.min}</div>
          </button>
        ))}
      </div>
      <Btn variant="outline" block icon={GraduationCap} href="/partner/training/">{L("Practise in Training Mode", "प्रशिक्षण मोड में अभ्यास करें")}</Btn>
      <SectionTitle>{L("Common questions", "सामान्य प्रश्न")}</SectionTitle>
      <div className="card divide-y divide-line overflow-hidden p-0">
        {FAQ.map((f, i) => (
          <div key={f.q}>
            <button className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>
              <span className="flex-1">{L(f.q, f.qh)}</span><ChevronDown className={`size-4 transition ${faq === i ? "rotate-180" : ""}`} />
            </button>
            {faq === i ? <p className="px-4 pb-3 text-sm text-muted">{L(f.a, f.ah)}</p> : null}
          </div>
        ))}
      </div>
      <SectionTitle>{L("Contact support", "सहायता से संपर्क")}</SectionTitle>
      <Card className="space-y-2">
        <Btn block icon={MessageCircle} href={`https://wa.me/91${st.supportWhatsapp}?text=${encodeURIComponent("नमस्ते, मुझे eMitra Referral ऐप में मदद चाहिए।")}`} className="bg-[#1fa855]">{L("WhatsApp support", "WhatsApp सहायता")}</Btn>
        <Btn variant="outline" block icon={Phone} href={`tel:${st.supportPhone}`}>{L("Call", "कॉल करें")} {st.supportPhone}</Btn>
        <Btn variant="ghost" block icon={Mail} href="mailto:support@emitra-referral.in">support@emitra-referral.in</Btn>
        <div className="flex items-center justify-center gap-1 text-xs text-muted"><Clock className="size-3" />{L("Mon–Sat, 9 AM – 7 PM", "सोम–शनि, सुबह 9 – शाम 7")}</div>
      </Card>
      <Modal open={!!video} onClose={() => setVideo(null)} title={video?.hi ?? ""}>
        {video ? (
          <div>
            <div className="flex aspect-video flex-col items-center justify-center rounded-xl bg-navy p-4 text-center text-white">
              <div className="text-xs opacity-70">{L("Step", "चरण")} {step + 1} / {video.steps.length}</div>
              <div className="mt-2 text-lg font-semibold">{video.steps[step]}</div>
            </div>
            <div className="mt-2 flex gap-1">{video.steps.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-green" : "bg-line"}`} />)}</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Btn variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>{L("Back", "पीछे")}</Btn>
              {step < video.steps.length - 1 ? <Btn onClick={() => setStep(step + 1)}>{L("Next", "आगे")}</Btn> : <Btn onClick={() => setVideo(null)}>{L("Done", "हो गया")}</Btn>}
            </div>
          </div>
        ) : null}
      </Modal>
    </Screen>
  );
}
