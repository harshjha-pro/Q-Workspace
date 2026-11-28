"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Clock, Headphones, Plus } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, NotFound, ShareButton } from "@/components/episode";
import { Cover, Section } from "@/components/ui";
import { published } from "@/data/episodes";
import { getTopic } from "@/data/topics";
import { compact } from "@/lib/format";
import { useGuard, useSession, useUI } from "@/lib/store";

export default function TopicPage() {
  const { slug } = useParams<{ slug: string }>();
  const topic = getTopic(slug);
  const following = useSession((s) => s.follows.includes(`topic:${slug}`));
  const toggleFollow = useSession((s) => s.toggleFollow);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  if (!topic) return <NotFound what="topic" />;
  const eps = published.filter((e) => e.topic === slug);
  const featured = (eps.length ? eps : published.slice(0, 4)).slice(0, 4);

  return (
    <Page>
      <Header title={topic.name} actions={<ShareButton title={topic.name} subtitle="Topic on Podwiser" url={`/explore/topic/${slug}`} />} />
      <div className="px-5 pt-3">
        <div className="relative">
          <Cover art={topic.cover} className="h-44 w-full" rounded="rounded-3xl" iconClass="h-20 w-20" />
          <button
            type="button"
            aria-pressed={following}
            onClick={() =>
              guard("follow topics", () => {
                toggleFollow(`topic:${slug}`);
                toast(following ? `Unfollowed ${topic.name}` : `Following ${topic.name}`);
              })
            }
            className="absolute bottom-3 right-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-brand shadow-md"
          >
            {following ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {following ? "Following" : "Follow Topic"}
          </button>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">{topic.name}</h1>
        <p className="mt-2 text-muted">{topic.description}</p>
        <div className="mt-5 grid grid-cols-2 divide-x divide-border rounded-2xl bg-surface py-3 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-center gap-3">
            <Headphones className="h-6 w-6 text-muted" />
            <div>
              <p className="text-xl font-extrabold">{compact(topic.episodeCount)}</p>
              <p className="text-xs text-muted">Episodes</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Clock className="h-6 w-6 text-muted" />
            <div>
              <p className="text-xl font-extrabold">{compact(topic.contentHours)}h+</p>
              <p className="text-xs text-muted">Content</p>
            </div>
          </div>
        </div>

        <Section title="Featured Episodes" href={`/search?topic=${slug}`}>
          <div className="divide-y divide-border">
            {featured.map((e) => (
              <EpisodeRow key={e.id} episode={e} meta={<>{e.durationMin} min · {e.takeaways.length + 9} key takeaways</>} />
            ))}
          </div>
        </Section>

        {topic.subtopics.length > 0 && (
          <Section title="Popular Subtopics" href={`/explore/topic/${slug}/subcategories`}>
            <div className="flex flex-wrap gap-2">
              {topic.subtopics.map((s) => (
                <Link key={s.slug} href={`/explore/topic/${slug}/subcategories`} className="inline-flex h-9 items-center rounded-full bg-surface-3 px-4 text-sm font-semibold">
                  {s.name}
                </Link>
              ))}
            </div>
          </Section>
        )}

        <Section title="Starter Paths" href="/explore/paths">
          <Link href="/explore/paths" className="block rounded-2xl bg-brand-softer p-4 font-semibold text-brand">
            New to {topic.name}? Start with a curated beginner path →
          </Link>
        </Section>
      </div>
    </Page>
  );
}
