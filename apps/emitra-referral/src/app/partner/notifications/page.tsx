"use client";

import { Megaphone, Settings } from "lucide-react";
import { usePartner } from "@/components/partner";
import { NotificationCentre } from "@/components/notifs";
import { Banner, Btn, Screen } from "@/components/ui";
import { outstandingFor } from "@/lib/store/selectors";

/** Screen 53 – Notifications */
export default function Notifications() {
  const { db, me, partner, act, L } = usePartner();
  const overdue = outstandingFor(db, partner.id).overdue.length > 0;
  const anns = db.announcements.filter((a) => a.effectiveFrom <= Date.now() && !a.seenBy.includes(me!.id) && (a.audience === "all" || a.audience === "active" || (a.audience === "overdue" && overdue)));
  return (
    <Screen title={L("Notifications", "सूचनाएँ")} back right={<a href="/partner/profile/notifications/" aria-label="Notification settings" className="rounded-full p-2 hover:bg-white/10"><Settings className="size-5" /></a>}>
      {anns.map((a) => (
        <Banner key={a.id} tone="purple" icon={Megaphone}>
          <b>{a.title}</b><div>{a.message}</div>
          <Btn variant="ghost" className="mt-1 min-h-8 px-0 text-xs" onClick={() => act.markAnnouncementSeen(a.id)}>{L("Got it", "समझ गया")}</Btn>
        </Banner>
      ))}
      <NotificationCentre />
    </Screen>
  );
}
