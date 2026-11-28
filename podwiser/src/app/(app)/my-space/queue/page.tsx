"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, GripVertical, Headphones, Plus, X } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodePlay, channelOf } from "@/components/episode";
import { Cover, Empty, IconButton, LinkButton } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { cn } from "@/lib/format";
import { useLibrary } from "@/lib/store";

/** Podcast Queue: drag the handle (pointer) or use the arrow buttons (keyboard) to reorder. */
export default function PodcastQueue() {
  const queue = useLibrary((s) => s.queue);
  const moveInQueue = useLibrary((s) => s.moveInQueue);
  const dequeue = useLibrary((s) => s.dequeue);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  const onMove = (y: number) => {
    const idx = rows.current.findIndex((r) => {
      if (!r) return false;
      const b = r.getBoundingClientRect();
      return y >= b.top && y <= b.bottom;
    });
    if (idx >= 0) setOver(idx);
  };

  return (
    <Page>
      <Header title="Podcast Queue" />
      <div className="px-5 pt-3">
        <p className="flex items-center gap-2 text-muted">
          <Headphones className="h-5 w-5" /> Your next episodes, ready to listen
        </p>
        {queue.length === 0 && <Empty title="Your queue is empty" action={<LinkButton href="/home">Find something to listen to</LinkButton>} />}
        <ul className="mt-3 space-y-2" onPointerMove={(e) => drag !== null && onMove(e.clientY)}>
          {queue.map((id, i) => {
            const e = getEpisode(id);
            if (!e) return null;
            return (
              <li
                key={id}
                ref={(el) => {
                  rows.current[i] = el;
                }}
                className={cn("flex items-center gap-1.5 rounded-2xl bg-surface p-2 shadow-[var(--shadow-card)] transition", drag === i && "opacity-60", over === i && drag !== null && drag !== i && "ring-2 ring-brand")}
              >
                <button
                  type="button"
                  aria-label={`Drag to reorder ${e.title}`}
                  className="touch-none cursor-grab p-1 text-subtle"
                  onPointerDown={(ev) => {
                    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
                    setDrag(i);
                    setOver(i);
                  }}
                  onPointerMove={(ev) => drag !== null && onMove(ev.clientY)}
                  onPointerUp={() => {
                    if (drag !== null && over !== null && drag !== over) moveInQueue(drag, over);
                    setDrag(null);
                    setOver(null);
                  }}
                >
                  <GripVertical className="h-5 w-5" />
                </button>
                <Cover art={e.cover} className="h-12 w-12" rounded="rounded-lg" />
                <Link href={`/episode/${e.id}`} className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold leading-snug">{e.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {e.durationMin} min · {channelOf(e)?.name}
                  </span>
                </Link>
                <div className="flex flex-col">
                  <IconButton label="Move up" className="h-7 w-7" disabled={i === 0} onClick={() => moveInQueue(i, i - 1)}>
                    <ChevronUp />
                  </IconButton>
                  <IconButton label="Move down" className="h-7 w-7" disabled={i === queue.length - 1} onClick={() => moveInQueue(i, i + 1)}>
                    <ChevronDown />
                  </IconButton>
                </div>
                <EpisodePlay episode={e} size={34} />
                <IconButton label={`Remove ${e.title} from queue`} className="h-8 w-8" onClick={() => dequeue(id)}>
                  <X className="text-muted" />
                </IconButton>
              </li>
            );
          })}
        </ul>
        <LinkButton href="/my-space/saved" variant="soft" block size="lg" className="mt-4">
          <Plus /> Add More Episodes
        </LinkButton>
      </div>
    </Page>
  );
}
