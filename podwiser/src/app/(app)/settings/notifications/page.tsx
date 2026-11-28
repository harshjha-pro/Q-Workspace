"use client";

import { Bell, CalendarClock, Mail, MessageCircle, Radio, Star } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Button, Card, Toggle } from "@/components/ui";
import { requestPush } from "@/lib/push";
import { useSession, useUI } from "@/lib/store";

const PUSH = [
  { k: "episodes", label: "New Episodes", I: Bell },
  { k: "guests", label: "Followed Guests", I: Star },
  { k: "channels", label: "Followed Channels", I: Radio },
  { k: "reminders", label: "Reminders", I: CalendarClock },
  { k: "community", label: "Community Activity", I: MessageCircle },
];

export default function NotificationPreferences() {
  const settings = useSession((s) => s.settings);
  const setSetting = useSession((s) => s.setSetting);
  const toast = useUI((s) => s.toast);
  return (
    <Page>
      <Header title="Notification Preferences" />
      <div className="space-y-5 px-5 pt-4">
        {settings.pushPermission !== "granted" && (
          <div className="rounded-2xl bg-brand-softer p-4 text-sm">
            <p className="font-semibold">Push is off on this device.</p>
            <p className="mt-1 text-muted">Your choices below are saved and apply once you allow notifications.</p>
            <Button
              size="sm"
              className="mt-3"
              onClick={async () => {
                const r = await requestPush();
                if (r === "needsInstall") return toast("On iPhone, add Podwiser to your Home Screen first");
                setSetting("pushPermission", r === "granted" ? "granted" : r === "denied" ? "denied" : r === "unsupported" ? "unsupported" : "default");
              }}
            >
              Allow notifications
            </Button>
          </div>
        )}
        <section>
          <h2 className="mb-2 font-bold">Push Notifications</h2>
          <Card className="divide-y divide-border">
            {PUSH.map(({ k, label, I }) => (
              <div key={k} className="flex items-center gap-3 p-4">
                <I className="h-5 w-5 text-muted" />
                <span className="flex-1">{label}</span>
                <Toggle checked={!!settings.push[k]} onChange={(v) => setSetting("push", { ...settings.push, [k]: v })} label={label} />
              </div>
            ))}
          </Card>
        </section>
        <section>
          <h2 className="mb-2 font-bold">Email Notifications</h2>
          <Card>
            <div className="flex items-center gap-3 p-4">
              <Mail className="h-5 w-5 text-muted" />
              <span className="flex-1">Product Updates</span>
              <Toggle checked={!!settings.email.product} onChange={(v) => setSetting("email", { ...settings.email, product: v })} label="Product updates by email" />
            </div>
          </Card>
        </section>
      </div>
    </Page>
  );
}
