"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, NotFound, ShareButton } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Avatar, Cover, PillTabs } from "@/components/ui";
import { publicCollections } from "@/data/community";
import { getEpisode } from "@/data/episodes";
import { communityUsers } from "@/data/people";
import { compact } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import type { CoverArt } from "@/lib/types";

/** Public Collection: a playlist someone made public (default #6). */
export default function PublicCollection() {
  const { id } = useParams<{ id: string }>();
  const mine = useLibrary((s) => s.playlists.find((p) => p.id === id && p.isPublic));
  const seed = publicCollections.find((c) => c.id === id);
  const [tab, setTab] = useState<"episodes" | "about">("episodes");
  const c = seed ?? (mine && { id: mine.id, title: mine.title, by: "you", description: "Your public collection.", episodeIds: mine.episodeIds, followers: 0, palette: mine.palette as CoverArt["palette"], icon: mine.icon });
  if (!c) return <NotFound what="collection" />;
  const owner = communityUsers.find((u) => u.handle === c.by);
  const eps = c.episodeIds.map((x) => getEpisode(x)!).filter(Boolean);

  return (
    <Page>
      <Header title="Public Collection" actions={<ShareButton title={c.title} subtitle={c.description} url={`/community/collection/${c.id}`} />} />
      <div className="px-5 pt-3">
        <Cover art={{ palette: c.palette, icon: c.icon }} className="h-40 w-full" rounded="rounded-3xl" iconClass="h-16 w-16" />
        <h1 className="mt-4 text-2xl font-extrabold">{c.title}</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-muted">
          {owner ? <Avatar name={owner.name} tint={owner.tint} size={22} /> : null} by {owner?.name ?? (c.by === "you" ? "You" : c.by)}
        </p>
        <p className="mt-2">{c.description}</p>
        <p className="mt-2 text-sm text-muted">
          {eps.length} Episodes · {compact(c.followers)} Followers
        </p>
        {c.by !== "you" && <FollowButton followKey={`collection:${c.id}`} name={c.title} className="mt-4 w-full" />}
        <PillTabs
          className="mt-5"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "episodes", label: "Episodes" },
            { value: "about", label: "About" },
          ]}
        />
        {tab === "episodes" ? (
          <div className="mt-2 divide-y divide-border">
            {eps.map((e) => (
              <EpisodeRow key={e.id} episode={e} meta={<>{e.durationMin} min · {compact(e.views)} plays</>} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-muted">Collections are public playlists made by listeners and the Podwiser team. Follow one to get new additions in your feed.</p>
        )}
      </div>
    </Page>
  );
}
