"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Download } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { Button, PillTabs } from "@/components/ui";
import { ConceptMapView, MindMapView, ProcessView, VisualFrame } from "@/components/visuals";
import { getEpisode } from "@/data/episodes";
import { useGuard, useLibrary, useUI } from "@/lib/store";

type V = "all" | "mind" | "concept" | "process";

export default function VisualLearning() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [v, setV] = useState<V>("all");
  const saveVisuals = useLibrary((s) => s.saveVisuals);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  if (!ep) return <NotFound />;
  const show = (k: V) => v === "all" || v === k;
  return (
    <Page>
      <EpisodeHeader episode={ep} title="Visual Learning" />
      <EpisodeTabs id={id} />
      <div className="space-y-4 px-5 pt-4">
        <p className="text-center text-muted">Explore podcast ideas visually</p>
        <PillTabs<V>
          value={v}
          onChange={setV}
          tabs={[
            { value: "all", label: "All" },
            { value: "mind", label: "Mind Map" },
            { value: "concept", label: "Concept Map" },
            { value: "process", label: "Process" },
          ]}
        />
        {show("mind") && (
          <VisualFrame title="Episode Insights Mind Map" filename={`${id}-mind-map.png`} saveLabel={null}>
            <MindMapView map={ep.mindMap} />
          </VisualFrame>
        )}
        {show("concept") && (
          <VisualFrame title="Concept Map" filename={`${id}-concept-map.png`} saveLabel={null}>
            <ConceptMapView map={ep.conceptMap} />
          </VisualFrame>
        )}
        {show("process") && (
          <VisualFrame title="Process Diagram" filename={`${id}-process.png`} saveLabel={null}>
            <ProcessView process={ep.process} />
          </VisualFrame>
        )}
        <Button
          variant="soft"
          block
          size="lg"
          onClick={() =>
            guard("save visuals", () => {
              saveVisuals(id);
              toast("Visuals saved to My Space");
            })
          }
        >
          <Download /> Save Visuals
        </Button>
        <p className="text-center text-xs text-subtle">Diagrams are drawn from editor-reviewed data. Tap ⤢ to view full screen.</p>
      </div>
    </Page>
  );
}
