"use client";

import { useEffect, useState } from "react";
import { PlusSquare, Share, Smartphone, Download } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Button, LogoMark } from "@/components/ui";
import { pushSupport } from "@/lib/push";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Install guide: the native prompt on Android/desktop, step-by-step on iOS. */
export default function Install() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const s = pushSupport();
    setIos(s.ios);
    setInstalled(s.standalone);
    const h = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  return (
    <AuthLayout>
      <div className="mt-6 flex flex-col items-center text-center">
        <span className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-navy">
          <LogoMark className="h-11" />
        </span>
        <h1 className="mt-6 text-2xl font-bold">Install Podwiser</h1>
        <p className="mt-2 text-muted">Add Podwiser to your Home Screen for full-screen reading, background sounds, offline access and notifications.</p>
      </div>

      {installed ? (
        <p className="mt-8 rounded-2xl bg-success-soft p-4 text-center font-semibold text-success">Podwiser is already installed on this device.</p>
      ) : ios ? (
        <ol className="mt-8 space-y-3">
          {[
            { icon: <Share className="h-5 w-5" />, text: "Tap the Share button in Safari's toolbar" },
            { icon: <PlusSquare className="h-5 w-5" />, text: "Choose “Add to Home Screen”" },
            { icon: <Smartphone className="h-5 w-5" />, text: "Open Podwiser from your Home Screen" },
          ].map((s, i) => (
            <li key={i} className="flex items-center gap-4 rounded-2xl bg-surface-2 p-4">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">{i + 1}</span>
              <span className="flex-1 font-medium">{s.text}</span>
              <span className="text-brand">{s.icon}</span>
            </li>
          ))}
        </ol>
      ) : evt ? (
        <Button
          block
          size="lg"
          className="mt-8"
          onClick={async () => {
            await evt.prompt();
            setEvt(null);
          }}
        >
          <Download /> Install app
        </Button>
      ) : (
        <p className="mt-8 rounded-2xl bg-surface-2 p-4 text-center text-sm text-muted">
          Use your browser menu and choose <span className="font-semibold text-text">Install app</span> or <span className="font-semibold text-text">Add to Home screen</span>.
        </p>
      )}
    </AuthLayout>
  );
}
