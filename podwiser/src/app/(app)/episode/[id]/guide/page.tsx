"use client";

import { useParams, useRouter } from "next/navigation";
import { Download, Info, Lightbulb, Share2, BookmarkPlus } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, NotFound } from "@/components/episode";
import { Button, Checkbox, ProgressBar } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { useGuard, useLibrary, useUI } from "@/lib/store";

/** Checklists & Guide. Progress counts items, so the header always matches the ticks (design fix). */
const NONE: string[] = [];

export default function GuidePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const ep = getEpisode(id);
  const done = useLibrary((s) => s.guideDone[id]) ?? NONE;
  const toggleGuideItem = useLibrary((s) => s.toggleGuideItem);
  const addChecklist = useLibrary((s) => s.addChecklist);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const openShare = useUI((s) => s.openShare);
  if (!ep) return <NotFound />;

  const total = ep.guide.sections.reduce((n, s) => n + s.items.length, 0);
  const pct = total ? (done.length / total) * 100 : 0;

  return (
    <Page>
      <EpisodeHeader episode={ep} title={ep.guide.title} save={false} />
      <div className="px-5 pt-4">
        <div className="flex items-center gap-3">
          <ProgressBar value={pct} />
          <span className="shrink-0 text-sm font-semibold text-muted">
            {done.length} of {total} completed
          </span>
        </div>
        <div className="mt-4 space-y-3">
          {ep.guide.sections.map((s, si) => {
            const sDone = s.items.filter((_, ii) => done.includes(`${si}:${ii}`)).length;
            return (
              <section key={s.title} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold">{s.title}</h2>
                  <span className="text-sm text-muted">
                    {sDone} / {s.items.length}
                  </span>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {s.items.map((it, ii) => {
                    const key = `${si}:${ii}`;
                    const on = done.includes(key);
                    return (
                      <li key={it} className="flex items-center gap-3">
                        <Checkbox round={false} checked={on} label={it} onChange={() => guard("track your progress", () => toggleGuideItem(id, key))} />
                        <span className={on ? "text-muted line-through" : ""}>{it}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" /> {s.tip}
                </p>
              </section>
            );
          })}
        </div>
        <div className="mt-4 flex gap-3 rounded-2xl bg-warning-soft p-4">
          <Lightbulb className="h-6 w-6 shrink-0 text-warning" />
          <div>
            <p className="font-bold">Step-by-Step Guide</p>
            <p className="text-sm text-muted">Follow these steps in order for the best result.</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button onClick={() => toast("PDF is generated when the episode is published (M3)")}>
            <Download /> Download PDF
          </Button>
          <Button variant="outline" onClick={() => openShare({ title: ep.guide.title, subtitle: `From “${ep.title}”`, url: `/episode/${id}/guide` })}>
            <Share2 /> Share Guide
          </Button>
        </div>
        <Button
          variant="soft"
          block
          className="mt-3"
          onClick={() =>
            guard("save checklists", () => {
              const cid = addChecklist({
                title: ep.guide.title,
                description: `From “${ep.title}”`,
                episodeId: id,
                icon: "check",
                tint: "purple",
                items: ep.guide.sections.flatMap((s, si) => s.items.map((it, ii) => ({ id: `${si}:${ii}`, text: it, done: done.includes(`${si}:${ii}`) }))),
              });
              toast("Saved to My Checklists");
              router.push(`/my-space/checklists/${cid}`);
            })
          }
        >
          <BookmarkPlus /> Save to My Checklists
        </Button>
      </div>
    </Page>
  );
}
