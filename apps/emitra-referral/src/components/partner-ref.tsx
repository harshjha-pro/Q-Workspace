"use client";

import { FileX } from "lucide-react";
import { usePartner } from "./partner";
import { Empty, Screen, useParam } from "./ui";

/** Loads a referral by ?id= – only from the partner's own centre (data isolation). */
export function usePartnerReferral() {
  const p = usePartner();
  const id = useParam("id");
  const r = p.refs.find((x) => x.id === id) ?? null;
  return { ...p, r, id };
}

export function NotFound() {
  const { L } = usePartner();
  return (
    <Screen title={L("Referral", "रेफ़रल")} back="/partner/referrals/">
      <Empty icon={FileX} title={L("Referral not found", "रेफ़रल नहीं मिला")} sub={L("It may belong to another centre.", "यह किसी अन्य केंद्र का हो सकता है।")} />
    </Screen>
  );
}
