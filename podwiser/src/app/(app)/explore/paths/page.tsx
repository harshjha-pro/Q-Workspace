"use client";

import { Clock, Headphones, ArrowRight } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Cover, LinkButton, Tag } from "@/components/ui";
import { learningPaths } from "@/data/episodes";
import { minutes } from "@/lib/format";

export default function StarterPaths() {
  return (
    <Page>
      <Header title="Starter Paths" />
      <div className="px-5 pt-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Beginner Starter Paths</h1>
        <p className="mt-1 text-muted">Structured learning journeys to get you started</p>
        <div className="mt-5 space-y-4">
          {learningPaths.map((p) => (
            <article key={p.id} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <Tag tone="success">{p.level}</Tag>
                <span className="flex items-center gap-1 text-sm text-muted">
                  <Clock className="h-4 w-4" /> {minutes(p.durationMin)}
                </span>
              </div>
              <div className="mt-3 flex gap-3">
                <Cover art={p.cover} className="h-24 w-24" rounded="rounded-xl" iconClass="h-10 w-10" />
                <div className="min-w-0">
                  <h2 className="text-xl font-bold leading-tight">{p.title}</h2>
                  <p className="mt-1 text-sm text-muted">{p.summary}</p>
                  <p className="mt-2 flex items-center gap-1 text-sm text-muted">
                    <Headphones className="h-4 w-4" /> {p.episodeIds.length} episodes
                  </p>
                </div>
              </div>
              <LinkButton href={`/explore/paths/${p.id}`} block className="mt-4">
                Start Path <ArrowRight />
              </LinkButton>
            </article>
          ))}
        </div>
      </div>
    </Page>
  );
}
