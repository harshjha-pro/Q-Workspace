"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Avatar, Empty, LinkButton } from "@/components/ui";
import { published } from "@/data/episodes";
import { people } from "@/data/people";
import { useSession } from "@/lib/store";

/** Followed Guest Updates: latest appearances of everyone you follow. */
export default function GuestUpdates() {
  const follows = useSession((s) => s.follows);
  const followed = people.filter((p) => follows.includes(`person:${p.id}`));
  return (
    <Page>
      <Header title="Guest Updates" />
      <div className="px-5 pt-3">
        {followed.length === 0 && <Empty title="You're not following any guests" action={<LinkButton href="/home">Discover guests</LinkButton>} />}
        {followed.map((p) => {
          const eps = published
            .filter((e) => e.guestIds.includes(p.id) || e.hostIds.includes(p.id))
            .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
            .slice(0, 2);
          return (
            <section key={p.id} className="mb-6">
              <div className="flex items-center gap-3">
                <Link href={`/people/${p.id}`}>
                  <Avatar name={p.name} tint={p.tint} size={56} />
                </Link>
                <div className="flex-1">
                  <Link href={`/people/${p.id}`} className="flex items-center gap-1 text-lg font-bold">
                    {p.name} {p.verified && <BadgeCheck className="h-5 w-5 fill-brand text-white" />}
                  </Link>
                  <p className="text-sm text-muted">{p.role}</p>
                </div>
                <FollowButton followKey={`person:${p.id}`} name={p.name} size="sm" />
              </div>
              <p className="mt-3 text-sm font-semibold text-muted">Latest Appearances</p>
              {eps.length === 0 ? (
                <p className="py-2 text-sm text-subtle">No appearances yet.</p>
              ) : (
                <div className="divide-y divide-border">
                  {eps.map((e) => (
                    <EpisodeRow key={e.id} episode={e} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Page>
  );
}
