"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookOpen, Bookmark, BookmarkCheck, CheckCircle2, Clock, ExternalLink, Flag, Lightbulb, ListPlus, MessageSquareQuote, HelpCircle } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeRow, EpisodeTabs, NotFound, channelOf, personName } from "@/components/episode";
import { SoundButton } from "@/components/sound";
import { Cover, IconButton, LinkButton, Section, SoftCard, Tag } from "@/components/ui";
import { getEpisode, published } from "@/data/episodes";
import { getTopic } from "@/data/topics";
import { date, ts } from "@/lib/format";
import { useGuard, useLibrary, useUI } from "@/lib/store";

export default function EpisodeOverview() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [more, setMore] = useState(false);
  const enqueue = useLibrary((s) => s.enqueue);
  const moments = useLibrary((s) => s.moments);
  const addMoment = useLibrary((s) => s.addMoment);
  const removeMoment = useLibrary((s) => s.removeMoment);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const openReport = useUI((s) => s.openReport);
  if (!ep) return <NotFound />;

  const ch = channelOf(ep);
  const names = [...ep.hostIds, ...ep.guestIds];
  const topic = getTopic(ep.topic);
  const similar = published.filter((e) => e.id !== ep.id && e.topic === ep.topic).slice(0, 3);
  const fallback = similar.length ? similar : published.filter((e) => e.id !== ep.id).slice(0, 3);

  return (
    <Page>
      <EpisodeHeader episode={ep} />
      <div className="bg-surface px-5 pb-4 pt-5">
        <div className="flex gap-4">
          <Cover art={ep.cover} label={ep.title} labelClass="text-base" className="h-32 w-32" iconClass="h-14 w-14 opacity-80 translate-y-3" />
          <div className="min-w-0 pt-1">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{ep.title}</h1>
            {names.length > 0 && (
              <p className="mt-1.5 text-sm text-muted">
                With{" "}
                {names.map((n, i) => (
                  <span key={n}>
                    <Link href={`/people/${n}`} className="font-medium text-text underline-offset-2 hover:underline">
                      {personName(n)}
                    </Link>
                    {i < names.length - 2 ? ", " : i === names.length - 2 ? " & " : ""}
                  </span>
                ))}
              </p>
            )}
            {ch && (
              <Link href={`/channel/${ch.id}`} className="mt-1 block text-sm font-semibold text-brand">
                {ch.name}
              </Link>
            )}
          </div>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-sm text-muted">
          <Clock className="h-4 w-4" /> {ep.durationMin} min episode · {date(ep.publishedAt)}
          {ep.number && <> · Ep. {ep.number}</>}
        </p>
        <div className="mt-4 flex items-center gap-3">
          <LinkButton href={`/episode/${ep.id}/summary`} size="lg" className="flex-1">
            <BookOpen /> Start Reading
          </LinkButton>
          <IconButton
            label="Add to Up Next"
            tone="soft"
            className="h-13 w-13"
            onClick={() =>
              guard("build your reading list", () => {
                enqueue(ep.id);
                toast("Added to Up Next");
              })
            }
          >
            <ListPlus />
          </IconButton>
          <SoundButton tone="soft" className="h-13 w-13" />
        </div>
      </div>
      <EpisodeTabs id={ep.id} />

      <div className="px-5">
        <SoftCard className="mt-5 flex gap-3 p-4">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[var(--tint-amber-fg)]" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand">Lead takeaway</p>
            <p className="mt-1 font-semibold">{ep.leadTakeaway}</p>
          </div>
        </SoftCard>

        <Section title="About this Episode">
          <p className={more ? "" : "line-clamp-3"}>{ep.about}</p>
          <button type="button" onClick={() => setMore(!more)} className="mt-1 font-semibold text-brand">
            {more ? "Show less" : "… Read more"}
          </button>
          <div className="mt-3 flex flex-wrap gap-2">
            {topic && (
              <Link href={`/explore/topic/${topic.slug}`}>
                <Tag>{topic.name}</Tag>
              </Link>
            )}
            <Tag tone="neutral">English</Tag>
            {ep.themes.slice(0, 3).map((t) => (
              <Tag key={t.word} tone="neutral">
                #{t.word}
              </Tag>
            ))}
          </div>
        </Section>

        <section className="mt-5 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
          <h2 className="flex items-center gap-2 font-bold">
            <Lightbulb className="h-5 w-5 text-[var(--tint-amber-fg)]" /> What you&apos;ll learn
          </h2>
          <ul className="mt-3 space-y-2">
            {ep.learn.map((l) => (
              <li key={l} className="flex items-start gap-2.5 text-[0.95rem]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 fill-brand text-white" /> {l}
              </li>
            ))}
          </ul>
        </section>

        <Section title="Best Quotes">
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5">
            {ep.quotes.map((q) => (
              <figure key={q.text} className="w-72 shrink-0 rounded-2xl bg-navy p-4 text-white">
                <MessageSquareQuote className="h-5 w-5 text-[#7fb0ff]" />
                <blockquote className="mt-2 font-semibold leading-snug">&ldquo;{q.text}&rdquo;</blockquote>
                <figcaption className="mt-3 flex items-center justify-between gap-2 text-sm text-white/70">
                  <span>
                    — {q.speaker} · {ts(q.ts)}
                  </span>
                  {(() => {
                    const saved = moments.find((m) => m.episodeId === ep.id && m.quote === q.text);
                    return (
                      <button
                        type="button"
                        aria-pressed={!!saved}
                        aria-label={saved ? "Remove from Saved Quotes" : "Save quote"}
                        onClick={() =>
                          guard("save quotes", () => {
                            if (saved) removeMoment(saved.id);
                            else addMoment({ episodeId: ep.id, ts: q.ts, quote: q.text });
                            toast(saved ? "Removed from Saved Quotes" : "Saved to My Space");
                          })
                        }
                        className="rounded-full bg-white/10 p-2 text-white"
                      >
                        {saved ? <BookmarkCheck className="h-4 w-4 fill-current" /> : <Bookmark className="h-4 w-4" />}
                      </button>
                    );
                  })()}
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>

        <Section title="Questions Answered">
          <ul className="space-y-2">
            {ep.questions.map((q) => (
              <li key={q} className="flex items-start gap-2.5 rounded-xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" /> {q}
              </li>
            ))}
          </ul>
        </Section>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link href={`/episode/${ep.id}/action`} className="rounded-2xl bg-brand p-4 text-white">
            <p className="font-bold">Take Action</p>
            <p className="mt-0.5 text-sm text-white/85">Tasks & checklist</p>
          </Link>
          <Link href={`/episode/${ep.id}/discussion`} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
            <p className="font-bold">Discussion</p>
            <p className="mt-0.5 text-sm text-muted">See what others think</p>
          </Link>
        </div>

        <Section title="Explore Further" href={`/search?topic=${ep.topic}`}>
          <div className="divide-y divide-border">
            {fallback.map((e) => (
              <EpisodeRow key={e.id} episode={e} />
            ))}
          </div>
        </Section>

        <div className="mt-6 flex flex-col items-start gap-3 border-t border-border pt-4 text-sm">
          <a href="#" onClick={(e) => (e.preventDefault(), toast("Original source links are added by editors in M3"))} className="inline-flex items-center gap-1.5 font-semibold text-brand">
            <ExternalLink className="h-4 w-4" /> Listen on the original source
          </a>
          <button type="button" onClick={() => openReport("episode")} className="inline-flex items-center gap-1.5 font-semibold text-muted">
            <Flag className="h-4 w-4" /> Report incorrect information
          </button>
        </div>
      </div>
    </Page>
  );
}
