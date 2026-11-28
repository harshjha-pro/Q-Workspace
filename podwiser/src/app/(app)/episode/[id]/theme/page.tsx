"use client";

import { useParams } from "next/navigation";
import { BarChart3, Bookmark, BookmarkCheck } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound, ShareButton } from "@/components/episode";
import { Button } from "@/components/ui";
import { WordCloud } from "@/components/visuals";
import { getEpisode } from "@/data/episodes";
import { useGuard, useLibrary, useUI } from "@/lib/store";

export default function ThemePage() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const saved = useLibrary((s) => s.savedThemes.includes(id));
  const toggleTheme = useLibrary((s) => s.toggleTheme);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  if (!ep) return <NotFound />;
  return (
    <Page>
      <EpisodeHeader episode={ep} title="Theme" save={false} />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-5">
        <h2 className="text-lg font-bold">Episode Theme</h2>
        <div className="mt-3">
          <WordCloud title={ep.themeTitle} words={ep.themes} />
        </div>
        <section className="mt-5 rounded-2xl bg-brand-softer p-4">
          <h3 className="flex items-center gap-2 font-bold">
            <BarChart3 className="h-5 w-5 text-brand" /> Key Theme Insight
          </h3>
          <p className="mt-2 text-muted">{ep.themeInsight}</p>
        </section>
        <div className="mt-5 flex items-center gap-3">
          <Button
            size="lg"
            className="flex-1"
            onClick={() =>
              guard("save themes", () => {
                toggleTheme(id);
                toast(saved ? "Theme removed" : "Theme saved to My Space");
              })
            }
          >
            {saved ? <BookmarkCheck /> : <Bookmark />} {saved ? "Saved" : "Save Theme"}
          </Button>
          <ShareButton tone="soft" title={`${ep.themeTitle}: the theme of ${ep.title}`} subtitle={ep.themeInsight} url={`/episode/${id}/theme`} />
        </div>
      </div>
    </Page>
  );
}
