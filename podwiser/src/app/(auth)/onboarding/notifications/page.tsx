"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, Smartphone } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Button, SoftCard, Toggle } from "@/components/ui";
import { requestPush } from "@/lib/push";
import { useSession } from "@/lib/store";

/** Step 3 of 3. On iOS outside the installed app, explains that push needs Add to Home Screen. */
export default function EnableNotifications() {
  const router = useRouter();
  const setSetting = useSession((s) => s.setSetting);
  const [on, setOn] = useState(true);
  const [needsInstall, setNeedsInstall] = useState(false);

  const finish = async () => {
    if (on) {
      const r = await requestPush();
      if (r === "needsInstall") {
        setNeedsInstall(true);
        setSetting("pushPermission", "default");
        return;
      }
      setSetting("pushPermission", r === "granted" ? "granted" : r === "unsupported" ? "unsupported" : r === "denied" ? "denied" : "default");
    }
    router.push("/home");
  };

  return (
    <AuthLayout step="Step 3 of 3">
      <div className="mt-10 flex flex-col items-center text-center">
        <span className="relative inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-brand-soft text-brand">
          <BellRing className="h-12 w-12" />
          <span className="absolute right-4 top-4 h-4 w-4 rounded-full border-2 border-surface bg-danger" />
        </span>
        <h1 className="mt-6 text-2xl font-bold">Enable Notifications</h1>
        <p className="mt-2 text-muted">Get notified about new episodes, personalized recommendations and more.</p>
        <div className="mt-8 flex items-center gap-4 rounded-2xl bg-surface-2 px-5 py-4">
          <span className="font-semibold">Allow notifications</span>
          <Toggle checked={on} onChange={setOn} label="Allow notifications" />
        </div>
      </div>

      {needsInstall && (
        <SoftCard className="mt-6 flex gap-3 p-4">
          <Smartphone className="mt-0.5 h-6 w-6 shrink-0 text-brand" />
          <div className="text-sm">
            <p className="font-bold">One extra step on iPhone</p>
            <p className="mt-1 text-muted">iOS only allows notifications from apps on your Home Screen. Add Podwiser first, then turn notifications on in Settings.</p>
            <Link href="/install" className="mt-2 inline-block font-semibold text-brand">
              Show me how
            </Link>
          </div>
        </SoftCard>
      )}

      <Button block size="lg" className="mt-auto" onClick={needsInstall ? () => router.push("/home") : finish}>
        Continue
      </Button>
    </AuthLayout>
  );
}
