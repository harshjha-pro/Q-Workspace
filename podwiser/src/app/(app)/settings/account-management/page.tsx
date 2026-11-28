"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Download, PauseCircle, Trash2 } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Sheet } from "@/components/sheets";
import { Button, Card, Input, ListRow } from "@/components/ui";
import { useLibrary, useSession, useUI } from "@/lib/store";

export default function AccountManagement() {
  const router = useRouter();
  const signOut = useSession((s) => s.signOut);
  const toast = useUI((s) => s.toast);
  const [confirm, setConfirm] = useState<null | "deactivate" | "delete">(null);
  const [typed, setTyped] = useState("");

  const download = () => {
    // Exports everything held for the user (plan §5.1, privacy-law duties).
    const data = { exportedAt: new Date().toISOString(), session: useSession.getState(), library: useLibrary.getState() };
    const blob = new Blob([JSON.stringify(data, (_, v) => (typeof v === "function" ? undefined : v), 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "podwiser-my-data.json";
    a.click();
    toast("Your data has been downloaded");
  };

  return (
    <Page>
      <Header title="Account Management" />
      <div className="space-y-4 px-5 pt-4">
        <Card className="overflow-hidden">
          <ListRow icon={<Download className="text-brand" />} title="Download My Data" subtitle="Get a copy of your data" onClick={download} />
          <ListRow icon={<PauseCircle className="text-warning" />} title="Deactivate Account" subtitle="Temporarily disable your account" onClick={() => setConfirm("deactivate")} />
          <ListRow icon={<Trash2 />} danger title="Delete Account" subtitle="Permanently delete your data" onClick={() => setConfirm("delete")} />
        </Card>
      </div>

      <Sheet open={confirm === "deactivate"} onClose={() => setConfirm(null)} title="Deactivate account?">
        <p className="text-muted">Your profile is hidden and notifications stop. Log in any time to reactivate.</p>
        <Button
          block
          size="lg"
          className="mt-5"
          onClick={() => {
            signOut();
            router.replace("/welcome");
          }}
        >
          Deactivate
        </Button>
      </Sheet>

      <Sheet open={confirm === "delete"} onClose={() => (setConfirm(null), setTyped(""))}>
        <div className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-danger" />
          <h2 className="mt-2 text-lg font-bold text-danger">Delete Account</h2>
          <p className="mt-1 text-sm text-muted">This action cannot be undone. Your notes, checklists, playlists and comments will be removed.</p>
          <label className="mt-4 block text-left text-sm font-semibold">
            Type DELETE to confirm
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} className="mt-1" autoComplete="off" />
          </label>
          <Button
            variant="danger"
            block
            size="lg"
            className="mt-4"
            disabled={typed !== "DELETE"}
            onClick={() => {
              try {
                localStorage.removeItem("pw-library");
                localStorage.removeItem("pw-player");
              } catch {
                /* ignore */
              }
              signOut();
              router.replace("/welcome");
            }}
          >
            Confirm Deletion
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}
