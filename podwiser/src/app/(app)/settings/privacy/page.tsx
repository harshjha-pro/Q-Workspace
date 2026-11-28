"use client";

import { useState } from "react";
import { Ban, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Sheet } from "@/components/sheets";
import { Avatar, Button, Card, ListRow, Toggle } from "@/components/ui";
import { communityUsers } from "@/data/people";
import { useSession, useUI } from "@/lib/store";

export default function PrivacySecurity() {
  const settings = useSession((s) => s.settings);
  const setSetting = useSession((s) => s.setSetting);
  const toast = useUI((s) => s.toast);
  const [sheet, setSheet] = useState<null | "blocked" | "sessions" | "2fa">(null);
  const [blocked, setBlocked] = useState([communityUsers[1]]);
  return (
    <Page>
      <Header title="Privacy & Security" />
      <div className="space-y-5 px-5 pt-4">
        <section>
          <h2 className="mb-2 font-bold">Privacy</h2>
          <Card className="divide-y divide-border">
            <div className="flex items-start gap-3 p-4">
              <span className="flex-1">
                <span className="block font-medium">Make my profile private</span>
                <span className="text-sm text-muted">Only approved followers can see your activity.</span>
              </span>
              <Toggle checked={settings.privateProfile} onChange={(v) => setSetting("privateProfile", v)} label="Make my profile private" />
            </div>
            <div className="flex items-start gap-3 p-4">
              <span className="flex-1">
                <span className="block font-medium">Data Sharing</span>
                <span className="text-sm text-muted">Help improve Podwiser with anonymous usage data.</span>
              </span>
              <Toggle checked={settings.dataSharing} onChange={(v) => setSetting("dataSharing", v)} label="Share anonymous usage data" />
            </div>
          </Card>
        </section>
        <Card className="overflow-hidden">
          <ListRow icon={<Ban />} title="Blocked Users" right={<span className="text-sm text-muted">{blocked.length}</span>} onClick={() => setSheet("blocked")} />
          <ListRow icon={<MonitorSmartphone />} title="Active Sessions" right={<span className="text-sm text-muted">2 devices</span>} onClick={() => setSheet("sessions")} />
          <ListRow icon={<ShieldCheck />} title="Two-Factor Authentication" right={<span className="text-sm text-muted">Off</span>} onClick={() => setSheet("2fa")} />
        </Card>
        <p className="text-xs text-subtle">See the Privacy Policy for how your data is used. You can download or delete your data in Account Management.</p>
      </div>

      <Sheet open={sheet === "blocked"} onClose={() => setSheet(null)} title="Blocked Users">
        {blocked.length === 0 && <p className="text-muted">You haven&apos;t blocked anyone.</p>}
        <ul className="space-y-2">
          {blocked.map((u) => (
            <li key={u.handle} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
              <Avatar name={u.name} tint={u.tint} size={40} />
              <span className="flex-1 font-semibold">{u.name}</span>
              <Button size="sm" variant="soft" onClick={() => (setBlocked((b) => b.filter((x) => x.handle !== u.handle)), toast(`Unblocked ${u.name}`))}>
                Unblock
              </Button>
            </li>
          ))}
        </ul>
      </Sheet>
      <Sheet open={sheet === "sessions"} onClose={() => setSheet(null)} title="Active Sessions">
        <ul className="space-y-2">
          {[
            ["This device", "Active now"],
            ["Chrome on Windows", "Last active 2 days ago"],
          ].map(([d, s], i) => (
            <li key={d} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
              <MonitorSmartphone className="h-6 w-6 text-muted" />
              <span className="flex-1">
                <span className="block font-semibold">{d}</span>
                <span className="text-sm text-muted">{s}</span>
              </span>
              {i > 0 && (
                <Button size="sm" variant="soft" onClick={() => toast("Session signed out")}>
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Sheet>
      <Sheet open={sheet === "2fa"} onClose={() => setSheet(null)} title="Two-Factor Authentication">
        <p className="text-muted">Add a second step when you log in, using an authenticator app. Set up arrives with accounts in M2.</p>
        <Button block size="lg" className="mt-5" onClick={() => (toast("2FA setup arrives in M2"), setSheet(null))}>
          Set up 2FA
        </Button>
      </Sheet>
    </Page>
  );
}
