"use client";

import { useState } from "react";
import { Lock, CalendarDays } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Field, Input, Screen, Toggle, toast } from "@/components/ui";

/** Screen 100 – Settlement Settings (weekly cycle, minimum settlement, grace period) */
export default function SettlementSettings() {
  const { db, act, L } = useAdmin();
  const st = db.settings;
  const [min, setMin] = useState(String(st.minimumSettlement / 100));
  const [grace, setGrace] = useState(String(st.overdueGraceDays));
  const [pause, setPause] = useState(st.pauseReferralsWhenOverdue);
  const dirty = Number(min) * 100 !== st.minimumSettlement || Number(grace) !== st.overdueGraceDays || pause !== st.pauseReferralsWhenOverdue;
  const valid = min !== "" && Number(min) >= 0 && grace !== "" && Number(grace) >= 0 && Number(grace) <= 30;
  const save = () => {
    act.updateSettings({ minimumSettlement: Math.round(Number(min) * 100), overdueGraceDays: Number(grace), pauseReferralsWhenOverdue: pause }, `Settlement settings: minimum ₹${min}, grace ${grace} days, pause when overdue ${pause ? "on" : "off"}`);
    toast(L("Settings saved", "सेटिंग सहेजी"));
  };
  return (
    <Staff p="settings" what="settlement settings">
      <Screen title={L("Settlement Settings", "सेटलमेंट सेटिंग")} back="/admin/settlements/" footer={<Btn block disabled={!dirty || !valid} onClick={save} data-testid="settle-settings-save">{L("Save", "सहेजें")}</Btn>}>
        <Card className="flex items-center gap-3">
          <CalendarDays className="size-6 text-blue" />
          <div className="flex-1"><div className="font-semibold">{L("Weekly cycle", "साप्ताहिक चक्र")}</div><div className="text-sm text-muted">{L("Monday – Sunday · statement every Monday", "सोमवार – रविवार · हर सोमवार स्टेटमेंट")}</div></div>
          <Lock className="size-4 text-muted" aria-label="fixed" />
        </Card>
        <Card className="space-y-3">
          <Field label={L("Minimum settlement amount (₹)", "न्यूनतम सेटलमेंट राशि (₹)")} hint={L("Statements below this amount carry forward to next week. Default ₹0.", "इससे कम राशि अगले सप्ताह में जुड़ती है। डिफ़ॉल्ट ₹0।")}><Input inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))} data-testid="min-settlement" /></Field>
          <Field label={L("Overdue grace period (days)", "बकाया छूट अवधि (दिन)")} hint={L("Days after the Monday statement before it is marked overdue. Default 3.", "सोमवार स्टेटमेंट के बाद बकाया मानने से पहले के दिन। डिफ़ॉल्ट 3।")}><Input inputMode="numeric" value={grace} onChange={(e) => setGrace(e.target.value.replace(/\D/g, ""))} data-testid="grace-days" /></Field>
          <Toggle label={L("Pause new referrals for overdue partners", "बकाया पार्टनर के नए रेफ़रल रोकें")} checked={pause} onChange={setPause} />
        </Card>
        <Banner tone="blue">{L("Per-partner minimum settlement can be set on the partner's Bank / UPI screen.", "पार्टनर-विशेष न्यूनतम सेटलमेंट पार्टनर की बैंक / UPI स्क्रीन पर सेट करें।")}</Banner>
      </Screen>
    </Staff>
  );
}
