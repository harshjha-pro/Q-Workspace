"use client";

import { useRef } from "react";
import { useParams } from "next/navigation";
import { BarChart3, Download, Share2, TrendingUp } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { Button } from "@/components/ui";
import { BarLabels, Bars, Donut, TrendLine, VisualFrame, downloadNode } from "@/components/visuals";
import { getEpisode } from "@/data/episodes";
import { useUI } from "@/lib/store";

/** Every figure shows its source and year (plan §3.3, §7.5). Charts are redrawn from data. */
export default function StatsPage() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const all = useRef<HTMLDivElement>(null);
  const toast = useUI((s) => s.toast);
  const openShare = useUI((s) => s.openShare);
  if (!ep) return <NotFound />;
  const { key, bars, trend } = ep.stats;
  const Source = ({ s, y }: { s: string; y: number }) => (
    <p className="mt-3 text-xs text-muted">
      Source: {s}, {y}
    </p>
  );
  return (
    <Page>
      <EpisodeHeader episode={ep} title="Stats & Data Used" />
      <EpisodeTabs id={id} />
      <div ref={all} className="space-y-4 bg-bg px-5 pt-4">
        <VisualFrame title="Key Statistic" icon={<BarChart3 className="h-5 w-5 text-brand" />} filename={`${id}-key-stat.png`} expandable={false} footer={<Source s={key.source} y={key.year} />}>
          <div className="flex items-center gap-5">
            <Donut value={key.value} suffix={key.suffix} />
            <p className="text-lg font-medium leading-snug">{key.caption}</p>
          </div>
        </VisualFrame>
        <VisualFrame title={bars.title} icon={<BarChart3 className="h-5 w-5 text-brand" />} filename={`${id}-insights.png`} expandable={false} footer={<Source s={bars.source} y={bars.year} />}>
          <Bars data={bars.data} />
          <BarLabels data={bars.data} />
        </VisualFrame>
        <VisualFrame title={trend.title} icon={<TrendingUp className="h-5 w-5 text-brand" />} filename={`${id}-trend.png`} expandable={false} footer={<Source s={trend.source} y={trend.year} />}>
          <div className="flex items-center gap-4">
            <div className="w-32 shrink-0">
              <p className="text-4xl font-extrabold">{trend.value}</p>
              <p className="text-sm text-muted">{trend.caption}</p>
            </div>
            <TrendLine points={trend.points} />
          </div>
        </VisualFrame>
      </div>
      <div className="mt-4 flex gap-3 px-5">
        <Button
          className="flex-1"
          onClick={async () => {
            try {
              await downloadNode(all.current, `${id}-stats.png`);
              toast("All stats saved as an image");
            } catch {
              toast("Could not save the image");
            }
          }}
        >
          <Download /> Save All Stats as Image
        </Button>
        <Button variant="outline" onClick={() => openShare({ title: `${ep.title}: Stats & Data`, subtitle: key.caption, url: `/episode/${id}/stats` })}>
          <Share2 /> Share
        </Button>
      </div>
      <p className="mt-3 px-5 text-center text-xs text-subtle">Prototype figures are sample data. Real figures carry their published source.</p>
    </Page>
  );
}
