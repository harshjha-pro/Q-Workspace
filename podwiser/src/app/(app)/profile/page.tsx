"use client";

import Link from "next/link";
import { BookOpen, CheckSquare, Library, Lightbulb, Pencil, Settings, ListMusic, Bell } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Avatar, Card, Empty, IconLink, LinkButton, ListRow } from "@/components/ui";
import { me } from "@/data/people";
import { useLibrary, useSession } from "@/lib/store";

export default function MyProfile() {
  const status = useSession((s) => s.status);
  const follows = useSession((s) => s.follows);
  const lib = useLibrary();
  if (status !== "user")
    return (
      <Page>
        <Header title="Profile" back={false} />
        <Empty
          icon="users"
          title="You're browsing as a guest"
          action={
            <div className="flex flex-col gap-2">
              <LinkButton href="/signup" size="lg">
                Create a free account
              </LinkButton>
              <LinkButton href="/login" variant="ghost">
                Log in
              </LinkButton>
              <LinkButton href="/settings/appearance" variant="ghost">
                Appearance settings
              </LinkButton>
            </div>
          }
        >
          Sign up to follow experts, keep notes and build your library.
        </Empty>
      </Page>
    );

  const completed = lib.checklists.filter((c) => c.items.length && c.items.every((i) => i.done)).length;
  return (
    <Page>
      <Header
        title="My Profile"
        back={false}
        actions={
          <>
            <IconLink href="/notifications" label="Notifications">
              <Bell />
            </IconLink>
            <IconLink href="/settings/account" label="Settings">
              <Settings />
            </IconLink>
          </>
        }
      />
      <div className="px-5 pt-5">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <Avatar name={me.name} tint={me.tint} size={104} />
            <Link href="/profile/edit" aria-label="Edit photo" className="absolute bottom-0 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full border-4 border-bg bg-brand text-white">
              <Pencil className="h-4 w-4" />
            </Link>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold">{me.name}</h1>
          <p className="text-sm text-muted">
            {me.tagline} · Podwiser member since {me.memberSince}
          </p>
          <div className="mt-5 grid w-full grid-cols-3">
            {[
              [me.followers, "Followers"],
              [follows.length, "Following"],
              [lib.savedTakeaways.length + lib.notes.length, "Insights"],
            ].map(([n, l]) => (
              <div key={l}>
                <p className="text-xl font-extrabold">{n}</p>
                <p className="text-sm text-muted">{l}</p>
              </div>
            ))}
          </div>
          <LinkButton href="/profile/edit" block className="mt-5">
            Edit Profile
          </LinkButton>
        </div>

        <Card className="mt-5 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Your Learning Stats</h2>
            <span className="text-sm text-muted">This month</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { n: lib.history.length, l: "Episodes", I: BookOpen, c: "text-success" },
              { n: lib.savedTakeaways.length, l: "Takeaways", I: Lightbulb, c: "text-[var(--tint-amber-fg)]" },
              { n: completed, l: "Checklists", I: CheckSquare, c: "text-[var(--tint-purple-fg)]" },
            ].map(({ n, l, I, c }) => (
              <div key={l} className="flex flex-col items-center rounded-xl bg-surface-2 py-3">
                <I className={`h-5 w-5 ${c}`} />
                <p className="mt-1 text-lg font-extrabold">{n}</p>
                <p className="text-xs text-muted">{l}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="mt-4 overflow-hidden">
          <ListRow href="/my-space/library" icon={<Library />} title="My Library" />
          <ListRow href="/my-space/takeaways" icon={<Lightbulb />} title="My Takeaways" />
          <ListRow href="/my-space/checklists" icon={<CheckSquare />} title="My Checklists" />
          <ListRow href="/my-space/playlists" icon={<ListMusic />} title="My Playlists & Collections" />
          <ListRow href={`/u/${me.handle}`} icon={<BookOpen />} title="View public profile" />
        </Card>
      </div>
    </Page>
  );
}
