"use client";

import { useL } from "@/lib/i18n/LanguageProvider";
import { PersonalSettings } from "@/components/settings";
import { Screen } from "@/components/ui";

/** Screen 55 – Language & Settings */
export default function SettingsPage() {
  const L = useL();
  return <Screen title={L("Language & Settings", "भाषा और सेटिंग")} back="/partner/profile/"><PersonalSettings returnTo="/partner/profile/settings/" /></Screen>;
}
