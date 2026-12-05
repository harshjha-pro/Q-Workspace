"use client";

import { Copy, MessageCircle, ExternalLink, ShieldCheck } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Banner, Btn, Card, Screen, copyText } from "@/components/ui";
import { trackPayload, trackUrl, whatsappShare } from "@/lib/track";

/** Screen 33 – Share Customer Status */
export default function Share() {
  const { db, r, L } = usePartnerReferral();
  if (!r) return <NotFound />;
  const url = trackUrl(db, r);
  const p = trackPayload(db, r);
  const msg = `${L("Namaste", "नमस्ते")} ${r.customer.name.split(" ")[0]} ji,\n${L("Your RTO application", "आपका आरटीओ आवेदन")} ${r.id} (${p.s.join(", ")}) ${L("status", "स्थिति")}: *${p.st}*.\n${L("Track here", "यहाँ देखें")}: ${url}\n– ${p.c}`;
  return (
    <Screen title={L("Share Status", "स्थिति साझा करें")} back sub={r.id}>
      <Card className="bg-emerald-50">
        <div className="text-xs font-semibold text-success">{L("WhatsApp message preview", "WhatsApp संदेश पूर्वावलोकन")}</div>
        <p className="mt-2 whitespace-pre-wrap text-sm">{msg}</p>
      </Card>
      <Btn block icon={MessageCircle} href={whatsappShare(msg, r.customer.mobile)}>{L("Send on WhatsApp", "WhatsApp पर भेजें")}</Btn>
      <Btn block variant="outline" icon={Copy} onClick={() => copyText(url, L("Tracking link copied", "ट्रैकिंग लिंक कॉपी हुआ"))}>{L("Copy tracking link", "ट्रैकिंग लिंक कॉपी करें")}</Btn>
      <Btn block variant="ghost" icon={ExternalLink} href={url}>{L("Preview customer page", "ग्राहक पेज देखें")}</Btn>
      <Banner tone="blue" icon={ShieldCheck}>{L("The customer page needs no login and shows masked name and mobile, the stage timeline and your centre's contact.", "ग्राहक पेज के लिए लॉगिन नहीं चाहिए; उसमें छिपा हुआ नाम व मोबाइल, चरण और आपके केंद्र का संपर्क दिखता है।")}</Banner>
    </Screen>
  );
}
