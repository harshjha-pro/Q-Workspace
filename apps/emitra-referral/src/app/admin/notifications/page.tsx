"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { useAdmin } from "@/components/admin";
import { NotificationCentre } from "@/components/notifs";
import { Screen } from "@/components/ui";

/** Screen 125 – Admin Notifications (delayed cases, payments, partner activity, approvals) */
export default function AdminNotifications() {
  const { L } = useAdmin();
  return (
    <Screen title={L("Notifications", "सूचनाएँ")} back="/admin/" right={<Link href="/admin/profile/" aria-label="Notification settings" className="rounded-full p-2 hover:bg-white/10"><Settings className="size-5" /></Link>}>
      <NotificationCentre />
    </Screen>
  );
}
