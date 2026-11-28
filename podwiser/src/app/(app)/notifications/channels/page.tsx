"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Cover, Empty, LinkButton } from "@/components/ui";
import { published } from "@/data/episodes";
import { channels } from "@/data/people";
import { useSession } from "@/lib/store";

/** Followed Channel Updates: newest episodes from channels you follow. */
export default function ChannelUpdates() {
  const follows = useSession((s) => s.follows);
  const followed = channels.filter((c) => follows.includes(`channel:${c.id}`));
  return (
    <Page>
      <Header title="Channel Updates" />
      <div className="px-5 pt-3">
        {followed.length === 0 && <Empty title="You're not following any channels" action={<LinkButton href="/home">Discover channels</LinkButton>} />}
        {followed.map((c) => {
          const eps = published
            .filter((e) => e.channelId === c.id)
            .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
            .slice(0, 2);
          return (
            <section key={c.id} className="mb-6">
              <div className="flex items-center gap-3">
                <Link href={`/channel/${c.id}`}>
                  <Cover art={c.cover} className="h-14 w-14" rounded="rounded-full" iconClass="h-7 w-7" />
                </Link>
                <div className="flex-1">
                  <Link href={`/channel/${c.id}`} className="flex items-center gap-1 text-lg font-bold">
                    {c.name} {c.verified && <BadgeCheck className="h-5 w-5 fill-brand text-white" />}
                  </Link>
                </div>
                <FollowButton followKey={`channel:${c.id}`} name={c.name} size="sm" />
              </div>
              <p className="mt-3 text-sm font-semibold text-muted">Latest Episodes</p>
              <div className="divide-y divide-border">
                {eps.map((e) => (
                  <EpisodeRow key={e.id} episode={e} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
