"use client";

import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Btn, Card, Field, Input, Screen, Select, Toggle, toast } from "@/components/ui";

/** Screen 99 – Reminder Schedule (day-before, due-day and after-due reminders) */
export default function Schedule() {
  const { db, act, L } = useAdmin();
  const [r, setR] = useState(db.settings.reminders);
  const ch = [{ value: "whatsapp", label: "WhatsApp" }, { value: "sms", label: "SMS" }, { value: "whatsapp+sms", label: "WhatsApp + SMS" }, { value: "push", label: L("App notification", "ऐप सूचना") }];
  const grace = db.settings.overdueGraceDays;
  return (
    <Staff p="settlements" what="reminder schedule">
      <Screen title={L("Reminder Schedule", "रिमाइंडर शेड्यूल")} back="/admin/settlements/"
        footer={<Btn block disabled={JSON.stringify(r) === JSON.stringify(db.settings.reminders)} onClick={() => { act.updateSettings({ reminders: r }, "Reminder schedule updated"); toast(L("Schedule saved", "शेड्यूल सहेजा")); }} data-testid="schedule-save">{L("Save schedule", "शेड्यूल सहेजें")}</Btn>}>
        <Card className="text-sm"><CalendarClock className="mr-1 inline size-4 text-blue" />{L(`Statements are generated on Monday; payment is due ${grace} days later (Thursday by default).`, `स्टेटमेंट सोमवार को बनता है; भुगतान ${grace} दिन बाद देय है (डिफ़ॉल्ट गुरुवार)।`)}</Card>
        <Card className="space-y-1">
          <Toggle label={L("1 day before due date", "देय तिथि से 1 दिन पहले")} checked={r.dayBefore.on} onChange={(v) => setR({ ...r, dayBefore: { ...r.dayBefore, on: v } })} />
          {r.dayBefore.on ? <Select aria-label="Day-before channel" value={r.dayBefore.channel} onChange={(e) => setR({ ...r, dayBefore: { ...r.dayBefore, channel: e.target.value } })} options={ch} /> : null}
        </Card>
        <Card className="space-y-1">
          <Toggle label={L("On due date", "देय तिथि पर")} checked={r.dueDay.on} onChange={(v) => setR({ ...r, dueDay: { ...r.dueDay, on: v } })} />
          {r.dueDay.on ? <Select aria-label="Due-day channel" value={r.dueDay.channel} onChange={(e) => setR({ ...r, dueDay: { ...r.dueDay, channel: e.target.value } })} options={ch} /> : null}
        </Card>
        <Card className="space-y-2">
          <Toggle label={L("After due date", "देय तिथि के बाद")} checked={r.afterDue.on} onChange={(v) => setR({ ...r, afterDue: { ...r.afterDue, on: v } })} />
          {r.afterDue.on ? (
            <>
              <Field label={L("Days after due", "देय तिथि के कितने दिन बाद")}><Input inputMode="numeric" value={String(r.afterDue.days)} onChange={(e) => setR({ ...r, afterDue: { ...r.afterDue, days: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) } })} /></Field>
              <Select aria-label="After-due channel" value={r.afterDue.channel} onChange={(e) => setR({ ...r, afterDue: { ...r.afterDue, channel: e.target.value } })} options={ch} />
            </>
          ) : null}
        </Card>
        <Card><Field label={L("Escalate to admin after (days overdue)", "कितने दिन बकाया पर एडमिन को एस्केलेट करें")}><Input inputMode="numeric" value={String(r.escalateAfterDays)} onChange={(e) => setR({ ...r, escalateAfterDays: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })} /></Field></Card>
      </Screen>
    </Staff>
  );
}
