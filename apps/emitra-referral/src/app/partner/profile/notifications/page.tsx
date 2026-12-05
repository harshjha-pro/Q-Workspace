"use client";

import { useL } from "@/lib/i18n/LanguageProvider";
import { NotificationPrefs } from "@/components/settings";
import { Screen } from "@/components/ui";

/** Screen 54 – Notification Preferences */
export default function NotifPrefs() {
  const L = useL();
  return <Screen title={L("Notification Preferences", "सूचना प्राथमिकताएँ")} back="/partner/profile/"><NotificationPrefs /></Screen>;
}
