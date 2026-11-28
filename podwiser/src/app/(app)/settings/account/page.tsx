"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Apple, AtSign, Bell, KeyRound, Link2, LogOut, Mail, Palette, Phone, Shield, ShieldCheck, Sparkles, Trash2, Smartphone } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { GoogleG } from "@/components/auth";
import { Sheet } from "@/components/sheets";
import { Button, Card, Field, Input, ListRow, Tag } from "@/components/ui";
import { useMe, useSession, useUI } from "@/lib/store";

/** Account Settings, now with Log out (missing in the designs) and the Connected Accounts / Security contents. */
export default function AccountSettings() {
  const router = useRouter();
  const me = useMe();
  const signOut = useSession((s) => s.signOut);
  const toast = useUI((s) => s.toast);
  const [sheet, setSheet] = useState<null | "password" | "connected" | "security" | "logout">(null);

  return (
    <Page>
      <Header title="Account Settings" />
      <div className="space-y-5 px-5 pt-4">
        <Card className="overflow-hidden">
          <ListRow icon={<AtSign className="text-brand" />} title="Username" subtitle={`@${me.handle}`} chevron={false} />
          <ListRow icon={<Mail className="text-brand" />} title="Email Address" subtitle={me.email || "Not added yet"} onClick={() => toast("Adding an email arrives with accounts in M2")} />
          <ListRow icon={<Phone className="text-brand" />} title="Phone Number" subtitle="Not added yet" onClick={() => toast("Phone is optional and used only for account recovery")} />
        </Card>

        <section>
          <h2 className="mb-2 font-bold">Account</h2>
          <Card className="overflow-hidden">
            <ListRow icon={<KeyRound />} title="Change Password" onClick={() => setSheet("password")} />
            <ListRow icon={<Link2 />} title="Connected Accounts" onClick={() => setSheet("connected")} />
            <ListRow icon={<Shield />} title="Account Security" onClick={() => setSheet("security")} />
            <ListRow icon={<ShieldCheck />} title="Privacy & Security" href="/settings/privacy" />
            <ListRow icon={<Trash2 />} title="Account Management" href="/settings/account-management" />
          </Card>
        </section>

        <section>
          <h2 className="mb-2 font-bold">Preferences</h2>
          <Card className="overflow-hidden">
            <ListRow icon={<Bell />} title="Notification Preferences" href="/settings/notifications" />
            <ListRow icon={<Sparkles />} title="Interests & Preferences" href="/settings/interests" />
            <ListRow icon={<Palette />} title="Language & Appearance" href="/settings/appearance" />
            <ListRow icon={<Smartphone />} title="Install App" href="/install" />
          </Card>
        </section>

        <Card className="overflow-hidden">
          <ListRow icon={<LogOut />} title="Log Out" chevron={false} danger onClick={() => setSheet("logout")} />
        </Card>
        <p className="text-center text-xs text-subtle">Podwiser prototype · v0.1</p>
      </div>

      <Sheet open={sheet === "password"} onClose={() => setSheet(null)} title="Change Password">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            toast("Password updated");
            setSheet(null);
          }}
        >
          <Field label="Current password">
            <Input type="password" autoComplete="current-password" required />
          </Field>
          <Field label="New password" hint="At least 8 characters">
            <Input type="password" autoComplete="new-password" minLength={8} required />
          </Field>
          <Button type="submit" block size="lg">
            Update Password
          </Button>
        </form>
      </Sheet>

      <Sheet open={sheet === "connected"} onClose={() => setSheet(null)} title="Connected Accounts">
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4">
            <GoogleG className="h-6 w-6" />
            <span className="flex-1 font-semibold">Google</span>
            <Tag tone="success">Connected</Tag>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4">
            <Apple className="h-6 w-6 fill-current" />
            <span className="flex-1 font-semibold">Apple</span>
            <Button size="sm" variant="soft" onClick={() => toast("Apple sign-in connects in M2")}>
              Connect
            </Button>
          </div>
          <p className="text-sm text-muted">Calendar and notes apps don&apos;t need a connection. Podwiser uses calendar files and your phone&apos;s share sheet.</p>
        </div>
      </Sheet>

      <Sheet open={sheet === "security"} onClose={() => setSheet(null)} title="Account Security">
        <div className="space-y-3">
          <ListRow icon={<ShieldCheck />} title="Two-Factor Authentication" subtitle="Off" href="/settings/privacy" />
          <ListRow icon={<Smartphone />} title="Active Sessions" subtitle="2 devices" href="/settings/privacy" />
          <p className="text-sm text-muted">Last sign-in: today on this device.</p>
        </div>
      </Sheet>

      <Sheet open={sheet === "logout"} onClose={() => setSheet(null)} title="Log out?">
        <p className="text-muted">Notes and checklists saved on this device will sync next time you log in.</p>
        <Button
          variant="danger"
          block
          size="lg"
          className="mt-5"
          onClick={() => {
            signOut();
            router.replace("/welcome");
          }}
        >
          Log Out
        </Button>
        <Button variant="ghost" block className="mt-2" onClick={() => setSheet(null)}>
          Cancel
        </Button>
      </Sheet>
    </Page>
  );
}
