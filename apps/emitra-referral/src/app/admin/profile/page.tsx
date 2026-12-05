"use client";

import { useState } from "react";
import { useAdmin } from "@/components/admin";
import { NotificationPrefs, PersonalSettings } from "@/components/settings";
import { Avatar, Btn, Card, Field, Input, KV, Pill, Screen, Tabs, toast } from "@/components/ui";

/** Screen 126 – Admin Profile & Settings (details, language, app lock, notification preferences) */
export default function AdminProfile() {
  const { me, act, L } = useAdmin();
  const [tab, setTab] = useState<"profile" | "settings" | "notifications">("profile");
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email ?? "");
  return (
    <Screen title={L("Profile & Settings", "प्रोफ़ाइल और सेटिंग")} back="/admin/more/">
      <Card className="flex items-center gap-4"><Avatar name={me.name} size="lg" /><div><div className="text-lg font-bold">{me.name}</div><Pill tone="purple">{me.role === "admin_owner" ? L("Owner", "मालिक") : `${L("Staff", "स्टाफ़")} · ${me.preset ?? "custom"}`}</Pill></div></Card>
      <Tabs value={tab} onChange={setTab} options={[{ value: "profile", label: L("Details", "विवरण") }, { value: "settings", label: L("App", "ऐप") }, { value: "notifications", label: L("Notifications", "सूचनाएँ") }]} />
      {tab === "profile" ? (
        <>
          <Card className="space-y-3">
            <Field label={L("Name", "नाम")}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Btn block disabled={(name === me.name && email === (me.email ?? "")) || name.trim().length < 2} onClick={() => { act.updateUser(me.id, { name: name.trim(), email: email.trim() || undefined }, "profile updated"); toast(L("Saved", "सहेजा")); }}>{L("Save", "सहेजें")}</Btn>
          </Card>
          <Card><KV k={L("Mobile (login)", "मोबाइल (लॉगिन)")} v={`+91 ${me.mobile}`} /></Card>
        </>
      ) : tab === "settings" ? <PersonalSettings returnTo="/admin/profile/" /> : <NotificationPrefs admin />}
    </Screen>
  );
}
