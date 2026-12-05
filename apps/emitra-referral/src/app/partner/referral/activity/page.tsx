"use client";

import { ArrowRightCircle, ShieldCheck, Store, Cog } from "lucide-react";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Card, Screen, fmtDateTime } from "@/components/ui";

/** Screen 31 – Referral Activity (internal admin notes are never shown to partners) */
export default function Activity() {
  const { db, r, L } = usePartnerReferral();
  if (!r) return <NotFound />;
  const who = (id: string) => (id === "system" ? "System" : db.users.find((u) => u.id === id)?.name ?? "Admin");
  const items = r.activity.filter((a) => !a.internal).sort((a, b) => b.at - a.at);
  const icon = { stage: ArrowRightCircle, admin: ShieldCheck, partner: Store, system: Cog };
  const tone = { stage: "text-blue", admin: "text-purple", partner: "text-green", system: "text-muted" };
  return (
    <Screen title={L("Referral Activity", "रेफ़रल गतिविधि")} back sub={r.id}>
      <Card>
        <ol className="space-y-4">
          {items.map((a, i) => {
            const I = icon[a.kind];
            return (
              <li key={i} className="flex gap-3">
                <I className={`mt-0.5 size-5 shrink-0 ${tone[a.kind]}`} />
                <div>
                  <div className="text-sm font-medium">{a.text}</div>
                  <div className="text-xs text-muted">{fmtDateTime(a.at)} · {a.kind === "partner" ? L("You", "आप") + ` (${who(a.by)})` : who(a.by)}</div>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
    </Screen>
  );
}
