"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MessageCircle, Send, ThumbsUp, Flag } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound, channelOf } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Avatar, Cover, PillTabs, Select } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { communityUsers } from "@/data/people";
import { cn, ts } from "@/lib/format";
import { useGuard, useMe, useUI } from "@/lib/store";

type Comment = { id: string; handle: string; text: string; ago: string; likes: number; liked?: boolean; mine?: boolean };

const seed: Comment[] = [
  { id: "c1", handle: "ananya", text: "Great insights on decision making biases!", ago: "2h ago", likes: 48 },
  { id: "c2", handle: "vikram", text: "This explains a lot about human behaviour.", ago: "3h ago", likes: 36 },
  { id: "c3", handle: "sneha", text: "Loved the practical examples.", ago: "4h ago", likes: 29 },
];

export default function Discussion() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [tab, setTab] = useState<"discussion" | "highlights">("discussion");
  const [order, setOrder] = useState<"top" | "new">("top");
  const [comments, setComments] = useState<Comment[]>(seed);
  const [text, setText] = useState("");
  const guard = useGuard();
  const me = useMe();
  const openReport = useUI((s) => s.openReport);
  const play = usePlay();
  if (!ep) return <NotFound />;
  const sorted = order === "top" ? [...comments].sort((a, b) => b.likes - a.likes) : comments;

  return (
    <Page>
      <EpisodeHeader episode={ep} title="Episode Discussion" save={false} />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-4">
        <Link href={`/episode/${id}`} className="flex items-center gap-3">
          <Cover art={ep.cover} className="h-16 w-16" rounded="rounded-xl" />
          <span>
            <span className="block text-lg font-bold leading-tight">{ep.title}</span>
            <span className="text-sm text-muted">
              {channelOf(ep)?.name} · {ep.durationMin} min
            </span>
          </span>
        </Link>
        <PillTabs
          className="mt-4"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "discussion", label: "Discussion" },
            { value: "highlights", label: "Highlights" },
          ]}
        />

        {tab === "highlights" ? (
          <ul className="mt-4 space-y-3">
            {ep.quotes.map((q) => (
              <li key={q.text} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
                <p className="font-semibold">&ldquo;{q.text}&rdquo;</p>
                <div className="mt-2 flex items-center justify-between text-sm text-muted">
                  <span>— {q.speaker}</span>
                  <button type="button" onClick={() => play(id, q.ts)} className="font-semibold text-brand">
                    ▶ {ts(q.ts)}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <Select value={order} onChange={(e) => setOrder(e.target.value as "top" | "new")} aria-label="Sort comments" compact className="mt-4">
              <option value="top">Top Comments</option>
              <option value="new">Newest</option>
            </Select>
            <ul className="mt-3 divide-y divide-border">
              {sorted.map((c) => {
                const u = c.mine ? { ...me, handle: me.handle } : communityUsers.find((x) => x.handle === c.handle)!;
                return (
                  <li key={c.id} className="flex gap-3 py-3.5">
                    <Link href={c.mine ? "/profile" : `/u/${u.handle}`}>
                      <Avatar name={u.name} tint={u.tint} size={40} />
                    </Link>
                    <div className="flex-1">
                      <p className="text-sm">
                        <span className="font-bold">{u.name}</span> <span className="text-subtle">{c.ago}</span>
                      </p>
                      <p className="mt-0.5">{c.text}</p>
                      <div className="mt-2 flex items-center gap-4 text-sm text-muted">
                        <button
                          type="button"
                          aria-pressed={!!c.liked}
                          onClick={() => guard("like comments", () => setComments((cs) => cs.map((x) => (x.id === c.id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x))))}
                          className={cn("inline-flex items-center gap-1", c.liked && "font-semibold text-brand")}
                        >
                          <ThumbsUp className={cn("h-4 w-4", c.liked && "fill-current")} /> {c.likes}
                        </button>
                        <button type="button" onClick={() => guard("reply", () => setText(`@${u.name.split(" ")[0]} `))} className="inline-flex items-center gap-1">
                          <MessageCircle className="h-4 w-4" /> Reply
                        </button>
                        {!c.mine && (
                          <button type="button" onClick={() => openReport("content")} className="ml-auto inline-flex items-center gap-1 text-subtle" aria-label={`Report comment by ${u.name}`}>
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <form
              className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mt-2 flex items-center gap-2 bg-bg py-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                guard("join the discussion", () => {
                  setComments((cs) => [{ id: String(Date.now()), handle: me.handle, text: text.trim(), ago: "now", likes: 0, mine: true }, ...cs]);
                  setText("");
                  setOrder("new");
                });
              }}
            >
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment..." aria-label="Add a comment" className="h-12 flex-1 rounded-full border border-border bg-surface px-4 outline-none focus:border-brand" />
              <button type="submit" aria-label="Post comment" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white disabled:opacity-50" disabled={!text.trim()}>
                <Send className="h-5 w-5" />
              </button>
            </form>
            <p className="pb-2 text-center text-xs text-subtle">Be kind. Comments are moderated and can be reported.</p>
          </>
        )}
      </div>
    </Page>
  );
}
