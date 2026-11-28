"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Avatar, Cover } from "@/components/ui";
import { published } from "@/data/episodes";
import { channels, people } from "@/data/people";

export default function GuestNetwork() {
  const { id } = useParams<{ id: string }>();
  const p = people.find((x) => x.id === id);
  if (!p) return <NotFound what="person" />;
  const related = p.relatedIds.map((r) => people.find((x) => x.id === r)!).filter(Boolean);
  const collabs = channels
    .map((c) => ({ c, n: published.filter((e) => e.channelId === c.id && (e.guestIds.includes(id) || e.hostIds.includes(id))).length }))
    .filter((x) => x.n > 0);

  return (
    <Page>
      <Header title="Guest Network" />
      <div className="px-5 pt-4">
        <h1 className="text-xl font-bold">Related Experts</h1>
        <p className="text-sm text-muted">People who often appear with {p.name}.</p>
        <ul className="mt-3 divide-y divide-border">
          {related.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <Link href={`/people/${r.id}`} className="flex flex-1 items-center gap-3">
                <Avatar name={r.name} tint={r.tint} size={48} />
                <span>
                  <span className="block font-bold">{r.name}</span>
                  <span className="text-sm text-muted">{r.role}</span>
                </span>
              </Link>
              <FollowButton followKey={`person:${r.id}`} name={r.name} size="sm" />
            </li>
          ))}
        </ul>
        <h2 className="mt-6 text-xl font-bold">Collaborations</h2>
        <ul className="mt-2 space-y-2">
          {collabs.length === 0 && <li className="text-muted">No shared shows yet.</li>}
          {collabs.map(({ c, n }) => (
            <li key={c.id}>
              <Link href={`/channel/${c.id}`} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <Cover art={c.cover} className="h-12 w-12" rounded="rounded-xl" iconClass="h-6 w-6" />
                <span className="flex-1">
                  <span className="block font-bold">{c.name}</span>
                  <span className="text-sm text-muted">
                    ({n} {n === 1 ? "episode" : "episodes"})
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 text-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
