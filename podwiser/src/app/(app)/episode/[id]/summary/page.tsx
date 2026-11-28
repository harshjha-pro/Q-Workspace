"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Bookmark, BookmarkCheck, Download, Plus, Share2, Trophy } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Button, Empty, LinkButton, PillTabs } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { ts } from "@/lib/format";
import { useGuard, useLibrary, useSession, useUI } from "@/lib/store";

type Tab = "summary" | "notes" | "takeaways";
type Length = "quick" | "short" | "detailed";

export default function SummaryPage() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [tab, setTab] = useState<Tab>("summary");
  const [length, setLength] = useState<Length>("short");
  const savedTakeaways = useLibrary((s) => s.savedTakeaways);
  const toggleTakeaway = useLibrary((s) => s.toggleTakeaway);
  const allNotes = useLibrary((s) => s.notes);
  const notes = allNotes.filter((n) => n.episodeId === id);
  const status = useSession((s) => s.status);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const openShare = useUI((s) => s.openShare);
  const play = usePlay();
  if (!ep) return <NotFound />;

  const Takeaways = (
    <section className="rounded-2xl bg-brand-softer p-4">
      <h3 className="flex items-center gap-2 font-bold">
        <Trophy className="h-5 w-5 text-[var(--tint-amber-fg)]" /> Key Takeaways
      </h3>
      <ol className="mt-3 space-y-3">
        {ep.takeaways.map((t, i) => {
          const saved = savedTakeaways.includes(t.id);
          return (
            <li key={t.id} className="flex items-start gap-3">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>
              <div className="flex-1">
                <p>{t.text}</p>
                <button type="button" onClick={() => play(ep.id, t.ts)} className="mt-0.5 text-xs font-semibold text-brand">
                  ▶ {ts(t.ts)}
                </button>
              </div>
              <button
                type="button"
                aria-label={saved ? "Remove from My Takeaways" : "Save to My Takeaways"}
                aria-pressed={saved}
                onClick={() =>
                  guard("save takeaways", () => {
                    toggleTakeaway(t.id);
                    toast(saved ? "Removed from My Takeaways" : "Saved to My Takeaways");
                  })
                }
                className="p-1 text-brand"
              >
                {saved ? <BookmarkCheck className="h-5 w-5 fill-current" /> : <Bookmark className="h-5 w-5" />}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );

  const text = {
    quick: ep.leadTakeaway,
    short: ep.summary,
    detailed: `${ep.summary} ${ep.about} The conversation moves through ${ep.chapters.length} chapters: ${ep.chapters.map((c) => c.title.toLowerCase()).join(", ")}.`,
  }[length];

  return (
    <Page>
      <EpisodeHeader episode={ep} title="Summary" save={false} />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-4">
        <PillTabs<Tab>
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "summary", label: "Summary" },
            { value: "notes", label: `My Notes${notes.length ? ` (${notes.length})` : ""}` },
            { value: "takeaways", label: "Takeaways" },
          ]}
        />

        {tab === "summary" && (
          <div className="mt-5 space-y-5">
            <section>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Episode Summary</h2>
                <div className="flex rounded-full bg-surface-3 p-0.5 text-xs font-semibold" role="radiogroup" aria-label="Summary length">
                  {(["quick", "short", "detailed"] as Length[]).map((l) => (
                    <button key={l} type="button" role="radio" aria-checked={length === l} onClick={() => setLength(l)} className={`rounded-full px-2.5 py-1 capitalize ${length === l ? "bg-surface text-brand shadow-sm" : "text-muted"}`}>
                      {l === "quick" ? "30s" : l === "detailed" ? "Full" : "Short"}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-2 leading-relaxed">{text}</p>
            </section>
            <section>
              <h2 className="text-lg font-bold">Key Points</h2>
              <ul className="mt-2 space-y-2">
                {ep.keyPoints.map((k) => (
                  <li key={k} className="flex items-start gap-3">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" /> {k}
                  </li>
                ))}
              </ul>
            </section>
            {Takeaways}
          </div>
        )}

        {tab === "takeaways" && <div className="mt-5">{Takeaways}</div>}

        {tab === "notes" &&
          (status !== "user" ? (
            <Empty icon="clipboard" title="Your notes live here" action={<LinkButton href="/signup">Create a free account</LinkButton>}>
              Sign up to write notes while you listen.
            </Empty>
          ) : (
            <div className="mt-5 space-y-3">
              {notes.length === 0 && <p className="text-muted">No notes on this episode yet.</p>}
              {notes.map((n) => (
                <div key={n.id} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
                  <p className="font-bold">{n.title}</p>
                  <p className="mt-1 text-sm text-muted">{n.body}</p>
                  {n.ts !== undefined && (
                    <button type="button" onClick={() => play(ep.id, n.ts)} className="mt-2 text-xs font-semibold text-brand">
                      ▶ {ts(n.ts)}
                    </button>
                  )}
                </div>
              ))}
              <Link href={`/episode/${id}/note`} className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-brand font-semibold text-brand">
                <Plus className="h-4 w-4" /> Add Note
              </Link>
            </div>
          ))}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => toast("PDF is generated when the episode is published (M3)")}>
            <Download /> Download PDF
          </Button>
          <Button onClick={() => openShare({ title: `${ep.title}: Summary`, subtitle: ep.summary, url: `/episode/${id}/summary`, quote: ep.leadTakeaway })}>
            <Share2 /> Share
          </Button>
        </div>
      </div>
    </Page>
  );
}
