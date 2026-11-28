"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodePlay, NotFound, ShareButton } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Button, Cover, Tag } from "@/components/ui";
import { getEpisode, getPath } from "@/data/episodes";
import { cn, minutes } from "@/lib/format";
import { useLibrary } from "@/lib/store";

export default function LearningPathPage() {
  const { id } = useParams<{ id: string }>();
  const path = getPath(id);
  const started = useLibrary((s) => s.pathsStarted.includes(id));
  const startPath = useLibrary((s) => s.startPath);
  const history = useLibrary((s) => s.history);
  const play = usePlay();
  if (!path) return <NotFound what="learning path" />;
  const eps = path.episodeIds.map((x) => getEpisode(x)!).filter(Boolean);
  const listened = (eid: string) => history.some((h) => h.id === eid);

  return (
    <Page>
      <Header title="" actions={<ShareButton title={path.title} subtitle="Learning path on Podwiser" url={`/explore/paths/${id}`} />} />
      <Cover art={path.cover} className="h-44 w-full" rounded="rounded-none" iconClass="h-20 w-20" />
      <div className="px-5 pt-4">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Tag tone="success">{path.level}</Tag>
          <Clock className="h-4 w-4" /> {minutes(path.durationMin)} · {eps.length} episodes
        </div>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight">{path.title}</h1>
        <p className="mt-1 text-muted">{path.summary}</p>

        <h2 className="mt-6 text-lg font-bold">What You&apos;ll Learn</h2>
        <ul className="mt-2 space-y-2">
          {path.learn.map((l) => (
            <li key={l} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" /> {l}
            </li>
          ))}
        </ul>

        <h2 className="mt-6 text-lg font-bold">Path Sequence</h2>
        <ol className="relative mt-3 space-y-3">
          <span className="absolute bottom-6 left-[15px] top-6 w-0.5 bg-border" aria-hidden />
          {eps.map((e, i) => {
            const done = listened(e.id);
            return (
              <li key={e.id} className="relative flex items-center gap-3">
                <span className={cn("z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold", done ? "border-success bg-success text-white" : i === 0 ? "border-brand bg-brand text-white" : "border-brand bg-surface text-brand")}>
                  {done ? "✓" : i + 1}
                </span>
                <Link href={`/episode/${e.id}`} className="flex flex-1 items-center justify-between gap-2 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                  <span>
                    <span className="block font-semibold leading-snug">{e.title}</span>
                    <span className="text-sm text-muted">{e.durationMin} min</span>
                  </span>
                  <EpisodePlay episode={e} size={36} tone="soft" />
                </Link>
              </li>
            );
          })}
        </ol>
        <Button
          block
          size="lg"
          className="mt-6"
          onClick={() => {
            startPath(id);
            const next = eps.find((e) => !listened(e.id)) ?? eps[0];
            play(next.id);
          }}
        >
          {started ? "Continue Learning" : "Start Learning"}
        </Button>
      </div>
    </Page>
  );
}
