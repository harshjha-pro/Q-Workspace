"use client";

import { Check, X } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { PERM_INFO } from "@/components/admin-staff";
import { Card, Screen } from "@/components/ui";
import { PRESETS } from "@/lib/store/seed";
import { STAFF_PERMS } from "@/lib/store/types";

const DESC = {
  processor: { en: "Handles referrals and documents day to day.", hi: "रोज़ाना रेफ़रल और दस्तावेज़ संभालते हैं।" },
  accounts: { en: "Manages partner payments, dues and settlements.", hi: "पार्टनर भुगतान, बकाया और सेटलमेंट संभालते हैं।" },
  manager: { en: "Oversees operations, partners and reports – no staff or settings changes.", hi: "संचालन, पार्टनर और रिपोर्ट देखते हैं – स्टाफ़ या सेटिंग नहीं।" },
} as const;

/** Screen 115 – Role Presets (Processor, Accounts, Manager) */
export default function Presets() {
  const { db, L } = useAdmin();
  return (
    <Staff p="staff" what="role presets">
      <Screen title={L("Role Presets", "भूमिका प्रीसेट")} back="/admin/staff/">
        {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => (
          <Card key={k}>
            <div className="flex items-center justify-between"><div className="text-lg font-bold capitalize">{k}</div><span className="text-xs text-muted">{db.users.filter((u) => u.preset === k && u.active).length} {L("staff", "स्टाफ़")}</span></div>
            <p className="text-sm text-muted">{L(DESC[k].en, DESC[k].hi)}</p>
            <ul className="mt-3 grid grid-cols-2 gap-1 text-sm">
              {STAFF_PERMS.map((p) => <li key={p} className="flex items-center gap-1.5">{PRESETS[k][p] ? <Check className="size-4 text-green" /> : <X className="size-4 text-muted" />}<span className={PRESETS[k][p] ? "" : "text-muted"}>{L(PERM_INFO[p].en, PERM_INFO[p].hi)}</span></li>)}
            </ul>
          </Card>
        ))}
        <p className="text-center text-xs text-muted">{L("Pick a preset on a staff member's permission screen, then fine-tune individual toggles (becomes Custom).", "स्टाफ़ की अनुमति स्क्रीन पर प्रीसेट चुनें, फिर अलग-अलग टॉगल बदलें (कस्टम बनेगा)।")}</p>
      </Screen>
    </Staff>
  );
}
