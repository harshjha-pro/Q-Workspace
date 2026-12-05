"use client";

import { Share2 } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Btn, Card, Screen } from "@/components/ui";
import { StageTimeline } from "@/components/stages";

/** Screen 27 – Stage Tracker */
export default function Stages() {
  const { db, r, L } = usePartnerReferral();
  if (!r) return <NotFound />;
  return (
    <Screen title={L("Stage Tracker", "चरण ट्रैकर")} back>
      <Card>
        <div className="text-xl font-bold">{r.id}</div>
        <div className="mb-4 text-sm text-muted">{r.customer.name} · {r.lines.map((l) => l.serviceName).join(", ")}</div>
        <StageTimeline db={db} r={r} />
      </Card>
      <Btn variant="outline" block icon={Share2} href={`/partner/referral/share/?id=${r.id}`}>{L("Share Status", "स्थिति साझा करें")}</Btn>
    </Screen>
  );
}
