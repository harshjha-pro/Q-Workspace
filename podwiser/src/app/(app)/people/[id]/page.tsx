"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, ChevronRight, Quote, ShieldCheck } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, NotFound, ShareButton } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Avatar, PillTabs, Tag } from "@/components/ui";
import { published } from "@/data/episodes";
import { people } from "@/data/people";

type Tab = "overview" | "episodes" | "network";

export default function GuestProfile() {
  const { id } = useParams<{ id: string }>();
  const p = people.find((x) => x.id === id);
  const [tab, setTab] = useState<Tab>("overview");
  if (!p) return <NotFound what="person" />;
  const eps = published.filter((e) => e.guestIds.includes(id) || e.hostIds.includes(id));
  const related = p.relatedIds.map((r) => people.find((x) => x.id === r)!).filter(Boolean);

  return (
    <Page>
      <Header title="" variant="plain" actions={<ShareButton title={p.name} subtitle={p.role} url={`/people/${id}`} />} />
      <div className="px-5">
        <div className="flex flex-col items-center text-center">
          <Avatar name={p.name} tint={p.tint} size={112} />
          <h1 className="mt-4 flex items-center gap-1.5 text-2xl font-extrabold">
            {p.name} {p.verified && <BadgeCheck className="h-6 w-6 fill-brand text-white" aria-label="Verified" />}
          </h1>
          <p className="text-muted">{p.role}</p>
          <div className="mt-4 flex items-center gap-2">
            <FollowButton followKey={`person:${id}`} name={p.name} />
          </div>
          {p.verified && <p className="mt-2 text-xs text-subtle">Verified by the editorial team · {p.lastVerified}</p>}
        </div>

        <PillTabs
          className="mt-6"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "overview", label: "Overview" },
            { value: "episodes", label: `Episodes (${eps.length})` },
            { value: "network", label: "Network" },
          ]}
        />

        {tab === "overview" && (
          <div className="mt-5 space-y-5">
            <p>{p.bio}</p>
            <div>
              <h2 className="font-bold">Expertise</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {p.expertise.map((x) => (
                  <Tag key={x}>{x}</Tag>
                ))}
              </div>
            </div>
            {p.quote && (
              <figure className="rounded-2xl bg-brand-softer p-4">
                <Quote className="h-6 w-6 text-brand" />
                <blockquote className="mt-1 text-lg font-bold">&ldquo;{p.quote}&rdquo;</blockquote>
                <figcaption className="mt-1 text-sm text-muted">— {p.name}</figcaption>
              </figure>
            )}
            <div className="overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
              <Link href={`/people/${id}/about`} className="flex items-center gap-3 border-b border-border p-4">
                <span className="flex-1 font-semibold">Background & career</span>
                <ChevronRight className="h-5 w-5 text-subtle" />
              </Link>
              <Link href={`/people/${id}/sources`} className="flex items-center gap-3 p-4">
                <ShieldCheck className="h-5 w-5 text-success" />
                <span className="flex-1 font-semibold">Verified sources</span>
                <ChevronRight className="h-5 w-5 text-subtle" />
              </Link>
            </div>
            {eps[0] && (
              <div>
                <h2 className="font-bold">Featured in</h2>
                <EpisodeRow episode={eps[0]} />
              </div>
            )}
          </div>
        )}

        {tab === "episodes" && (
          <div className="mt-3 divide-y divide-border">
            {eps.length === 0 && <p className="py-6 text-muted">No published episodes yet.</p>}
            {eps.map((e) => (
              <EpisodeRow key={e.id} episode={e} />
            ))}
          </div>
        )}

        {tab === "network" && (
          <div className="mt-4">
            <Link href={`/people/${id}/network`} className="mb-3 inline-flex text-sm font-semibold text-brand">
              Open full network →
            </Link>
            <ul className="space-y-2">
              {related.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                  <Link href={`/people/${r.id}`} className="flex flex-1 items-center gap-3">
                    <Avatar name={r.name} tint={r.tint} size={44} />
                    <span className="flex-1">
                      <span className="block font-bold">{r.name}</span>
                      <span className="text-sm text-muted">{r.role}</span>
                    </span>
                  </Link>
                  <FollowButton followKey={`person:${r.id}`} name={r.name} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Page>
  );
}
