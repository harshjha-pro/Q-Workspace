"use client";

import { CalendarClock, Info } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Banner, Card, KV, Screen, fmtDate } from "@/components/ui";
import { isDelayed, DAY } from "@/lib/store/selectors";

/** Screen 28 – Expected Completion */
export default function Eta() {
  const { db, r, L, svc } = usePartnerReferral();
  if (!r) return <NotFound />;
  const s = svc(r.lines[0].serviceId);
  const delayed = isDelayed(r);
  const done = !!r.completedAt;
  const revisions = r.activity.filter((a) => a.text.startsWith("Expected completion revised"));
  const daysLeft = Math.ceil((r.expectedAt - Date.now()) / DAY);
  return (
    <Screen title={L("Expected Completion", "अपेक्षित पूर्णता")} back>
      <Card className="text-center">
        <CalendarClock className={`mx-auto size-10 ${delayed ? "text-warning" : "text-blue"}`} />
        <div className="mt-2 text-sm text-muted">{done ? L("Completed on", "पूर्ण हुआ") : L("Expected by", "अपेक्षित तिथि")}</div>
        <div className="text-2xl font-bold">{fmtDate(done ? r.completedAt! : r.expectedAt)}</div>
        {!done ? <div className={`mt-1 text-sm font-semibold ${delayed ? "text-warning" : "text-success"}`}>{delayed ? `${L("Delayed by", "देरी")} ${-daysLeft} ${L("days", "दिन")}` : `${daysLeft} ${L("days left", "दिन बाकी")}`}</div> : null}
      </Card>
      {r.delayReason ? <Banner tone="orange" icon={Info}><b>{L("Reason for delay", "देरी का कारण")}:</b> {r.delayReason}</Banner> : delayed ? <Banner tone="orange">{L("This case is taking longer than usual. Our team is following up.", "इस मामले में सामान्य से अधिक समय लग रहा है। हमारी टीम फॉलो-अप कर रही है।")}</Banner> : null}
      <Card>
        <KV k={L("Standard turnaround", "मानक समय")} v={s?.turnaround ?? "—"} />
        <KV k={L("Submitted", "जमा")} v={fmtDate(r.submittedAt)} />
        <KV k={L("Current stage", "वर्तमान चरण")} v={r.stageHistory[r.stageHistory.length - 1]?.label} />
      </Card>
      {revisions.length ? (
        <Card>
          <div className="mb-1 font-semibold">{L("Revised status", "संशोधित स्थिति")}</div>
          {revisions.map((a, i) => <div key={i} className="border-t border-line py-2 text-sm first:border-0">{a.text}<div className="text-xs text-muted">{fmtDate(a.at)}</div></div>)}
        </Card>
      ) : null}
      <p className="text-center text-xs text-muted">{db.settings.supportPhone ? `${L("Questions? Call", "प्रश्न? कॉल करें")} ${db.settings.supportPhone}` : null}</p>
    </Screen>
  );
}
