"use client";

import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Screen } from "@/components/ui";
import { MessageThread } from "@/components/thread";

/** Screen 127 – Referral Message Thread (partner side) */
export default function Messages() {
  const { r } = usePartnerReferral();
  if (!r) return <NotFound />;
  return (
    <Screen title={r.id} back sub={`${r.customer.name} · ${r.lines.map((l) => l.serviceName).join(", ")}`}>
      <MessageThread r={r} side="partner" />
    </Screen>
  );
}
