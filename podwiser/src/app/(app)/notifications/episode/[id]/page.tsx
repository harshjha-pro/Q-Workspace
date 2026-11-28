"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, BookOpen, Lightbulb, Play } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound, ShareButton, channelOf } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Button, Cover, LinkButton } from "@/components/ui";
import { getEpisode } from "@/data/episodes";

/** New Episode notification: details and a quick way to act. */
export default function NewEpisodeNotification() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const play = usePlay();
  if (!ep) return <NotFound />;
  const ch = channelOf(ep);
  return (
    <Page>
      <Header title="New Episode" actions={<ShareButton title={ep.title} subtitle={ch?.name} url={`/episode/${id}`} />} />
      <div className="px-5 pt-4">
        <Cover art={ep.cover} label={ch?.name} labelClass="text-3xl" className="mx-auto aspect-square w-56" rounded="rounded-3xl" iconClass="h-20 w-20 translate-y-4" />
        {ch && (
          <Link href={`/channel/${ch.id}`} className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-muted">
            {ch.verified && <BadgeCheck className="h-4 w-4 fill-brand text-white" />} {ch.name}
          </Link>
        )}
        <h1 className="mt-1 text-2xl font-extrabold leading-tight">{ep.title}</h1>
        <p className="mt-1 text-sm text-muted">Episode · {ep.durationMin} min · 2h ago</p>
        <p className="mt-3">{ep.about}</p>
        <Button block size="lg" className="mt-5" onClick={() => play(ep.id)}>
          <Play className="fill-current" /> Play
        </Button>
        <LinkButton href={`/episode/${id}`} variant="soft" block size="lg" className="mt-3">
          <BookOpen /> View Episode
        </LinkButton>
        <section className="mt-6">
          <h2 className="flex items-center gap-2 font-bold">
            <Lightbulb className="h-5 w-5 text-[var(--tint-amber-fg)]" /> Key Takeaways
          </h2>
          <ul className="mt-2 space-y-2">
            {ep.takeaways.map((t) => (
              <li key={t.id} className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-text" /> {t.text}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}
