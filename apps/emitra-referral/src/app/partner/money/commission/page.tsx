"use client";

import { Star, Lock, Info, CalendarClock } from "lucide-react";
import { usePartner, Perm } from "@/components/partner";
import { Banner, Card, Screen, fmtDate, Pill } from "@/components/ui";
import { rateFor, SOURCE_LABEL, rulesInForce } from "@/lib/store/selectors";

/** Screen 43 – Commission Details */
function Inner() {
  const { db, partner, L, svcName } = usePartner();
  const own = rulesInForce(db.rules, Date.now()).find((r) => r.partnerId === partner.id && r.serviceId === null);
  const headline = own?.rate ?? db.settings.defaultCommissionRate;
  const upcoming = db.rules.filter((r) => r.partnerId === partner.id && r.effectiveFrom > Date.now());
  return (
    <Screen title={L("Commission Details", "कमीशन विवरण")} back>
      <Card className="bg-sky">
        <div className="flex items-center gap-3"><Star className="size-10 text-amber-500" fill="currentColor" /><div><div className="text-sm text-muted">{L("Your Commission Rate", "आपकी कमीशन दर")}</div><div className="text-3xl font-bold text-navy">{headline}%</div></div></div>
        <div className="mt-2 text-center text-sm">{L("Based on Service Fee Only (Govt. Fee Excluded)", "केवल सेवा शुल्क पर (सरकारी शुल्क शामिल नहीं)")}</div>
      </Card>
      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-[1.6fr_0.6fr_1.2fr] bg-slate-50 px-4 py-2 text-xs font-semibold text-muted"><span>{L("Service", "सेवा")}</span><span>{L("Rate", "दर")}</span><span>{L("Source", "स्रोत")}</span></div>
        {db.services.filter((s) => s.active).map((s) => {
          const r = rateFor(db, partner.id, s);
          return (
            <div key={s.id} className="grid grid-cols-[1.6fr_0.6fr_1.2fr] items-center border-t border-line px-4 py-2.5 text-sm">
              <span>{svcName(s)}</span><b>{r.rate}%</b><span><Pill tone={r.source === "global" ? "gray" : r.source === "service_default" ? "blue" : "green"}>{SOURCE_LABEL[r.source]}</Pill></span>
            </div>
          );
        })}
      </div>
      {upcoming.length ? <Banner tone="purple" icon={CalendarClock}>{upcoming.map((u) => `${u.serviceId ? svcName(db.services.find((s) => s.id === u.serviceId)) : L("All services", "सभी सेवाएँ")}: ${u.rate}% ${L("from", "से")} ${fmtDate(u.effectiveFrom)}`).join(" · ")}</Banner> : null}
      <Banner tone="orange" icon={Lock}>{L("The rate is locked on each referral when it is submitted. Later rate changes don't affect referrals already in progress. Commission is confirmed when the case is completed.", "हर रेफ़रल पर जमा करते समय दर लॉक हो जाती है। बाद के बदलाव चालू रेफ़रल पर लागू नहीं होते। मामला पूरा होने पर कमीशन पुष्ट होता है।")}</Banner>
      <Card className="text-sm"><div className="mb-1 flex items-center gap-2 font-semibold"><Info className="size-4" />{L("Example", "उदाहरण")}</div>{L("Customer pays ₹1,500 (₹1,000 service + ₹500 govt). At 20% you keep ₹200 and remit ₹1,300.", "ग्राहक ₹1,500 देता है (₹1,000 सेवा + ₹500 सरकारी)। 20% पर आप ₹200 रखते हैं और ₹1,300 जमा करते हैं।")}</Card>
    </Screen>
  );
}

export default function Commission() {
  return <Perm p="view_earnings" what="view commission"><Inner /></Perm>;
}
