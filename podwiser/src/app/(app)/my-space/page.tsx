"use client";

import Link from "next/link";
import { Bookmark, CheckSquare, ChevronRight, FileText, ListMusic, Settings, Target, Lightbulb, Library, Clock } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow } from "@/components/episode";
import { Card, Cover, IconLink, Section } from "@/components/ui";
import { WeekBars } from "@/components/visuals";
import { getEpisode } from "@/data/episodes";
import { useLibrary } from "@/lib/store";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function MySpaceDashboard() {
  const { history, saved, savedTakeaways, queue } = useLibrary();
  const weekMinutes = DAYS.map((_, i) => history.filter((h) => (new Date(h.at).getDay() + 6) % 7 === i).reduce((n, h) => n + h.minutes, 0));
  const totalMin = history.reduce((n, h) => n + h.minutes, 0);
  const last = history.at(-1);
  const cont = last ? getEpisode(last.id) : undefined;
  const recentSaved = saved.slice(0, 2).map((s) => getEpisode(s.id)!).filter(Boolean);

  const quick = [
    { href: "/my-space/library", label: "My Library", icon: Library },
    { href: "/my-space/takeaways", label: "Takeaways", icon: Lightbulb },
    { href: "/my-space/notes", label: "My Notes", icon: FileText },
    { href: "/my-space/checklists", label: "Checklists", icon: CheckSquare },
    { href: "/my-space/moments", label: "Moments", icon: Bookmark },
    { href: "/my-space/playlists", label: "Playlists", icon: ListMusic },
    { href: "/my-space/queue", label: `Queue (${queue.length})`, icon: Clock },
    { href: "/my-space/goals", label: "Goals", icon: Target },
  ];

  return (
    <Page>
      <Header
        title="My Space"
        back={false}
        actions={
          <IconLink href="/settings/account" label="Settings">
            <Settings />
          </IconLink>
        }
      />
      <div className="px-5 pt-4">
        <h1 className="text-[1.7rem] font-extrabold leading-tight">
          Your knowledge,
          <br />
          all in one place 👋
        </h1>

        <Card className="mt-5 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Your Learning Activity</h2>
            <span className="text-sm text-muted">This Week</span>
          </div>
          <div className="mt-3 grid grid-cols-3">
            <Stat n={history.length} label="Episodes" />
            <Stat n={savedTakeaways.length} label="Takeaways" />
            <Stat n={`${Math.floor(totalMin / 60)}h ${totalMin % 60}m`} label="Listening" />
          </div>
          <div className="mt-4">
            <WeekBars values={weekMinutes} labels={DAYS} />
          </div>
        </Card>

        {cont && (
          <Link href={`/episode/${cont.id}`} className="mt-4 flex items-center gap-3 rounded-2xl bg-brand p-3 text-white shadow-[0_8px_24px_-10px_rgba(30,111,232,0.8)]">
            <Cover art={cont.cover} className="h-14 w-14" rounded="rounded-xl" />
            <span className="flex-1">
              <span className="block text-lg font-bold">Continue Learning</span>
              <span className="text-sm text-white/85">{cont.title}</span>
            </span>
            <ChevronRight className="h-6 w-6" />
          </Link>
        )}

        <Section title="Recently Saved" href="/my-space/saved">
          <div className="divide-y divide-border rounded-2xl bg-surface px-3 shadow-[var(--shadow-card)]">
            {recentSaved.map((e) => (
              <EpisodeRow key={e.id} episode={e} meta={<>{e.durationMin} min · {e.takeaways.length} takeaways</>} />
            ))}
          </div>
        </Section>

        <Section title="Quick Access">
          <div className="grid grid-cols-4 gap-2.5">
            {quick.map(({ href, label, icon: I }) => (
              <Link key={href} href={href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-surface px-1 py-3 text-center text-xs font-semibold shadow-[var(--shadow-card)]">
                <I className="h-6 w-6 text-brand" />
                {label}
              </Link>
            ))}
          </div>
        </Section>
      </div>
    </Page>
  );
}

function Stat({ n, label }: { n: number | string; label: string }) {
  return (
    <div>
      <p className="text-2xl font-extrabold">{n}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
