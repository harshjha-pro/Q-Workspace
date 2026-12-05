"use client";

import { Suspense } from "react";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { MessageThread } from "@/components/thread";
import { Screen } from "@/components/ui";

/** Screen 127 – Referral Message Thread (admin side) */
function Inner() {
  const { r, L, partnerOf } = useAdminReferral();
  if (!r) return <RefNotFound />;
  return (
    <Screen title={L("Messages", "संदेश")} back={`/admin/referral/?id=${r.id}`} sub={`${r.id} · ${partnerOf(r.partnerId)?.centreName}`}>
      <MessageThread r={r} side="admin" />
    </Screen>
  );
}

export default function AdminMessages() {
  return <Staff p="referrals" what="messages"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
