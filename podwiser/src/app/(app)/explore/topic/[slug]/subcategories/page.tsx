"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, Lightbulb, Search, ArrowRight } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound } from "@/components/episode";
import { IconLink, IconTile, SoftCard } from "@/components/ui";
import { getTopic } from "@/data/topics";

export default function Subcategories() {
  const { slug } = useParams<{ slug: string }>();
  const topic = getTopic(slug);
  if (!topic) return <NotFound what="topic" />;
  const subs = topic.subtopics.length
    ? topic.subtopics
    : [{ slug: "basics", name: `${topic.name} Basics`, episodes: Math.round(topic.episodeCount / 4), icon: topic.icon, tint: topic.tint }];
  return (
    <Page>
      <Header
        title="Subcategories"
        actions={
          <IconLink href={`/search?topic=${slug}`} label="Search">
            <Search />
          </IconLink>
        }
      />
      <div className="space-y-3 px-5 pt-4">
        {subs.map((s) => (
          <Link key={s.slug} href={`/search?topic=${slug}&q=${encodeURIComponent(s.name)}`} className="flex items-center gap-4 rounded-2xl bg-surface p-3.5 shadow-[var(--shadow-card)]">
            <IconTile icon={s.icon} tint={s.tint} size="lg" />
            <div className="flex-1">
              <p className="text-lg font-bold">{s.name}</p>
              <p className="text-sm text-muted">{s.episodes} episodes</p>
            </div>
            <ChevronRight className="h-5 w-5 text-subtle" />
          </Link>
        ))}
        <SoftCard className="mt-4 p-4">
          <div className="flex gap-3">
            <Lightbulb className="h-6 w-6 shrink-0 text-[var(--tint-amber-fg)]" />
            <div>
              <p className="font-bold">Pro tip</p>
              <p className="text-sm text-muted">Start with our beginner paths if you&apos;re new to the topic.</p>
            </div>
          </div>
          <Link href="/explore/paths" className="mt-3 flex h-11 items-center justify-center gap-1 rounded-full bg-surface font-semibold text-brand">
            View Starter Paths <ArrowRight className="h-4 w-4" />
          </Link>
        </SoftCard>
      </div>
    </Page>
  );
}
