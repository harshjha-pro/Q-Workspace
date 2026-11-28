"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Avatar, Button, Field, Input, Textarea } from "@/components/ui";
import { useMe, useSession, useUI } from "@/lib/store";

export default function EditProfile() {
  const router = useRouter();
  const toast = useUI((s) => s.toast);
  const me = useMe();
  const setDisplayName = useSession((s) => s.setDisplayName);
  const [f, setF] = useState({ name: me.name, username: me.handle, bio: me.bio, website: me.website });
  const valid = f.name.trim().length > 0 && /^[a-z0-9_.]{3,20}$/.test(f.username) && (!f.website || /^https?:\/\/\S+$/.test(f.website));
  return (
    <Page>
      <Header title="Edit Profile" />
      <form
        className="px-5 pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          setDisplayName(f.name.trim());
          toast("Profile saved");
          router.back();
        }}
      >
        <div className="flex flex-col items-center">
          <label className="relative cursor-pointer">
            <Avatar name={f.name || "?"} tint={me.tint} size={104} />
            <span className="absolute bottom-0 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full border-4 border-bg bg-brand text-white">
              <Camera className="h-4 w-4" />
            </span>
            <input type="file" accept="image/*" className="sr-only" onChange={() => toast("Photo uploads go to storage in M2")} />
          </label>
          <span className="mt-2 text-sm font-semibold text-brand">Change Photo</span>
        </div>
        <div className="mt-6 space-y-4">
          <Field label="Display Name" required>
            <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
          </Field>
          <Field label="Username" hint="Your login username can’t be changed during the preview">
            <Input value={f.username} readOnly className="bg-surface-2 text-muted" />
          </Field>
          <Field label="Bio" hint={`${f.bio.length}/160`}>
            <Textarea maxLength={160} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} className="min-h-24" />
          </Field>
          <Field label="Website (optional)">
            <Input type="url" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} placeholder="https://" />
          </Field>
        </div>
        <Button type="submit" block size="lg" className="mt-6" disabled={!valid}>
          Save Changes
        </Button>
      </form>
    </Page>
  );
}
