"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, ChevronRight } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, NotFound, ShareButton } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Avatar, Cover, PillTabs, Tag } from "@/components/ui";
import { published } from "@/data/episodes";
import { channels, communityUsers, people } from "@/data/people";
import { compact } from "@/lib/format";

type Tab = "about" | "episodes" | "followers";

export default function ChannelProfile() {
  const { id } = useParams<{ id: string }>();
  const c = channels.find((x) => x.id === id);
  const [tab, setTab] = useState<Tab>("about");
  if (!c) return <NotFound what="channel" />;
  const host = people.find((p) => p.id === c.hostId);
  const eps = published.filter((e) => e.channelId === id);

  return (
    <Page>
      <Header title="" variant="plain" actions={<ShareButton title={c.name} subtitle={c.tagline} url={`/channel/${id}`} />} />
      <div className="px-5">
        <div className="flex flex-col items-center text-center">
          <Cover art={c.cover} className="h-28 w-28" rounded="rounded-full" iconClass="h-12 w-12" />
          <h1 className="mt-4 flex items-center gap-1.5 text-2xl font-extrabold">
            {c.name} {c.verified && <BadgeCheck className="h-6 w-6 fill-brand text-white" aria-label="Verified" />}
          </h1>
          <p className="mt-1 text-muted">{c.tagline}</p>
          <p className="mt-2 font-bold">{compact(c.followers)} Followers</p>
          <FollowButton followKey={`channel:${id}`} name={c.name} className="mt-4 w-48" />
        </div>
        <PillTabs
          className="mt-6"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "about", label: "About" },
            { value: "episodes", label: "Episodes" },
            { value: "followers", label: "Followers" },
          ]}
        />
        {tab === "about" && (
          <div className="mt-5 space-y-5">
            <p>{c.about}</p>
            <div>
              <h2 className="font-bold">Topics</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {c.topics.map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>
            </div>
            {host && (
              <div>
                <h2 className="font-bold">Hosted by</h2>
                <Link href={`/people/${host.id}`} className="mt-2 flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                  <Avatar name={host.name} tint={host.tint} size={48} />
                  <span className="flex-1">
                    <span className="block font-bold">{host.name}</span>
                    <span className="text-sm text-muted">{host.role}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-subtle" />
                </Link>
              </div>
            )}
            <Link href={`/channel/${id}/episodes`} className="block rounded-2xl bg-brand-softer p-4 font-semibold text-brand">
              See all {eps.length} episodes →
            </Link>
          </div>
        )}
        {tab === "episodes" && (
          <div className="mt-3 divide-y divide-border">
            {eps.map((e) => (
              <EpisodeRow key={e.id} episode={e} />
            ))}
          </div>
        )}
        {tab === "followers" && (
          <ul className="mt-4 space-y-2">
            {communityUsers.map((u) => (
              <li key={u.handle}>
                <Link href={`/u/${u.handle}`} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                  <Avatar name={u.name} tint={u.tint} size={40} />
                  <span>
                    <span className="block font-bold">{u.name}</span>
                    <span className="text-sm text-muted">{u.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  );
}
