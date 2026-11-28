"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Bookmark, Heart, MessageCircle, Mic, Search, Share2 } from "lucide-react";
import { BrandBar, Page } from "@/components/chrome";
import { MoreButton, channelOf } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Avatar, Button, Cover, IconLink, LinkButton, PillTabs } from "@/components/ui";
import { posts, publicCollections } from "@/data/community";
import { getEpisode } from "@/data/episodes";
import { communityUsers } from "@/data/people";
import { cn } from "@/lib/format";
import { useGuard, useLibrary, useSession, useUI } from "@/lib/store";

type Tab = "foryou" | "following" | "topics";

export default function CommunityFeed() {
  const [tab, setTab] = useState<Tab>("foryou");
  const [liked, setLiked] = useState<string[]>([]);
  const [menu, setMenu] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string[]>([]);
  const status = useSession((s) => s.status);
  const follows = useSession((s) => s.follows);
  const interests = useSession((s) => s.interests);
  const toggleSave = useLibrary((s) => s.toggleSave);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const openShare = useUI((s) => s.openShare);
  const openReport = useUI((s) => s.openReport);

  const feed = posts
    .filter((p) => !blocked.includes(p.handle))
    .filter((p) => (tab === "following" ? follows.includes(`user:${p.handle}`) : tab === "topics" ? interests.some((i) => p.topic.toLowerCase().includes(i.slice(0, 5))) : true));
  const menuPost = posts.find((p) => p.id === menu);

  return (
    <Page>
      <BrandBar
        actions={
          <>
            <IconLink href="/search" label="Search">
              <Search />
            </IconLink>
            <IconLink href="/notifications" label="Notifications" dot>
              <Bell />
            </IconLink>
          </>
        }
      />
      <div className="px-5">
        <h1 className="sr-only">Community</h1>
        <PillTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "foryou", label: "For You" },
            { value: "following", label: "Following" },
            { value: "topics", label: "My Topics" },
          ]}
        />
        {status !== "user" && (
          <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#1e3a8a] via-[#4338ca] to-[#7c3aed] p-5 text-white">
            <Mic className="absolute -right-4 -bottom-4 h-32 w-32 text-white/15" />
            <p className="text-xl font-extrabold">Join the Podwiser Community</p>
            <p className="mt-1 text-white/85">Discuss. Share. Learn.</p>
            <LinkButton href="/signup" variant="white" size="sm" className="mt-4">
              Join Now
            </LinkButton>
          </div>
        )}

        {feed.length === 0 && <p className="py-10 text-center text-muted">{tab === "following" ? "Follow people to see their posts here." : "Nothing here yet."}</p>}
        <ul className="mt-2 divide-y divide-border">
          {feed.map((p) => {
            const u = communityUsers.find((x) => x.handle === p.handle)!;
            const e = getEpisode(p.episodeId)!;
            const isLiked = liked.includes(p.id);
            return (
              <li key={p.id} className="py-4">
                <div className="flex items-center gap-3">
                  <Link href={`/u/${u.handle}`}>
                    <Avatar name={u.name} tint={u.tint} size={42} />
                  </Link>
                  <div className="flex-1">
                    <Link href={`/u/${u.handle}`} className="font-bold">
                      {u.name}
                    </Link>
                    <p className="text-xs text-muted">
                      {p.ago} · {p.topic}
                    </p>
                  </div>
                  <MoreButton onClick={() => setMenu(p.id)} />
                </div>
                <p className="mt-2">{p.text}</p>
                <Link href={`/episode/${e.id}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-surface-2 p-2.5">
                  <Cover art={e.cover} className="h-14 w-14" rounded="rounded-xl" />
                  <span>
                    <span className="block font-bold leading-snug">{e.title}</span>
                    <span className="text-sm text-muted">
                      {e.number ? `Ep. ${e.number} · ` : ""}
                      {e.durationMin} min · {channelOf(e)?.name}
                    </span>
                  </span>
                </Link>
                <div className="mt-3 flex items-center gap-5 text-sm text-muted">
                  <button type="button" aria-pressed={isLiked} onClick={() => guard("like posts", () => setLiked((l) => (isLiked ? l.filter((x) => x !== p.id) : [...l, p.id])))} className={cn("inline-flex items-center gap-1.5", isLiked && "text-danger")}>
                    <Heart className={cn("h-5 w-5", isLiked && "fill-current")} /> {p.likes + (isLiked ? 1 : 0)}
                  </button>
                  <Link href={`/episode/${e.id}/discussion`} className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-5 w-5" /> {p.comments}
                  </Link>
                  <button type="button" aria-label="Save episode" onClick={() => guard("save episodes", () => (toggleSave(e.id), toast("Saved to My Space")))} className="ml-auto">
                    <Bookmark className="h-5 w-5" />
                  </button>
                  <button type="button" aria-label="Share" onClick={() => openShare({ title: e.title, subtitle: `Shared by ${u.name}`, url: `/episode/${e.id}`, quote: p.text })}>
                    <Share2 className="h-5 w-5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="mt-4">
          <h2 className="mb-3 text-lg font-bold">Public Collections</h2>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5">
            {publicCollections.map((c) => (
              <Link key={c.id} href={`/community/collection/${c.id}`} className="w-56 shrink-0 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
                <Cover art={{ palette: c.palette, icon: c.icon }} className="h-24 w-full" rounded="rounded-none" iconClass="h-10 w-10" />
                <div className="p-3">
                  <p className="font-bold">{c.title}</p>
                  <p className="text-xs text-muted">
                    {c.episodeIds.length} episodes · {(c.followers / 1000).toFixed(1)}K followers
                  </p>
                </div>
              </Link>
            ))}
            <Link href="/community/checklist/startup-validation" className="w-56 shrink-0 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
              <p className="text-xs font-bold uppercase text-brand">Public checklist</p>
              <p className="mt-1 font-bold">Startup Validation Checklist</p>
              <p className="mt-1 text-xs text-muted">3.2K uses · 1.1K saves</p>
            </Link>
          </div>
        </section>
      </div>

      <Sheet open={!!menuPost} onClose={() => setMenu(null)} title="Post options">
        {menuPost && (
          <div className="space-y-2">
            <Button variant="soft" block onClick={() => (openReport("content"), setMenu(null))}>
              Report post
            </Button>
            <Button
              variant="ghost"
              block
              className="text-danger"
              onClick={() => {
                setBlocked((b) => [...b, menuPost.handle]);
                toast("User blocked. You won't see their posts.");
                setMenu(null);
              }}
            >
              Block {communityUsers.find((x) => x.handle === menuPost.handle)?.name}
            </Button>
          </div>
        )}
      </Sheet>
    </Page>
  );
}
