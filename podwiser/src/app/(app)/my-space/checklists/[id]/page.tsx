"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Bell, Bookmark, CalendarDays, CalendarCheck, ChevronRight, Globe, Lock } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound } from "@/components/episode";
import { Button, Checkbox, IconButton, IconTile, ProgressBar } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { cn, date } from "@/lib/format";
import { downloadIcs } from "@/lib/ics";
import { useLibrary, useUI } from "@/lib/store";
import { useState } from "react";

export default function ChecklistDetails() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const c = useLibrary((s) => s.checklists.find((x) => x.id === id));
  const toggleItem = useLibrary((s) => s.toggleChecklistItem);
  const complete = useLibrary((s) => s.completeChecklist);
  const toast = useUI((s) => s.toast);
  const openShare = useUI((s) => s.openShare);
  const [isPublic, setPublic] = useState(false);
  if (!c) return <NotFound what="checklist" />;
  const done = c.items.filter((i) => i.done).length;
  const p = c.items.length ? Math.round((done / c.items.length) * 100) : 0;
  const ep = c.episodeId ? getEpisode(c.episodeId) : undefined;

  return (
    <Page>
      <Header
        title="Checklist Details"
        actions={
          <IconButton label="Share checklist" onClick={() => openShare({ title: c.title, subtitle: c.description, url: `/community/checklist/${c.id}` })}>
            <Bookmark />
          </IconButton>
        }
      />
      <div className="px-5 pt-4">
        <div className="flex gap-4">
          <IconTile icon={c.icon} tint={c.tint} size="lg" className="h-20 w-20" />
          <div>
            <h1 className="text-2xl font-extrabold leading-tight">{c.title}</h1>
            <p className="mt-1 text-muted">{c.description}</p>
            {ep && (
              <Link href={`/episode/${ep.id}`} className="mt-1 inline-block text-sm font-semibold text-brand">
                From: {ep.title}
              </Link>
            )}
          </div>
        </div>
        <div className="mt-6 flex items-center justify-between font-bold">
          <span>
            {done} of {c.items.length} completed
          </span>
          <span>{p}%</span>
        </div>
        <ProgressBar value={p} className="mt-2" tone={p === 100 ? "success" : "brand"} />

        <ul className="mt-4 space-y-1">
          {c.items.map((i) => (
            <li key={i.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-2.5">
                <Checkbox checked={i.done} label={i.text} onChange={() => toggleItem(c.id, i.id)} />
                <span className={cn("text-[1.02rem]", i.done && "text-muted line-through")}>{i.text}</span>
              </label>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-2">
          {c.due && (
            <button
              type="button"
              onClick={() => downloadIcs({ title: c.title, details: c.items.map((i) => `☐ ${i.text}`).join("\n"), date: c.due! })}
              className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 p-4 text-left"
            >
              <CalendarDays className="h-6 w-6 text-muted" />
              <span className="flex-1">
                <span className="block text-sm text-muted">Due Date</span>
                <span className="font-semibold">{date(c.due)}</span>
              </span>
              <span className="text-xs font-semibold text-brand">Add to calendar</span>
              <ChevronRight className="h-5 w-5 text-subtle" />
            </button>
          )}
          <Link href="/reminders/new" className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4">
            <Bell className="h-6 w-6 text-muted" />
            <span className="flex-1">
              <span className="block text-sm text-muted">Reminder</span>
              <span className="font-semibold">{c.reminder ?? "Add a reminder"}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-subtle" />
          </Link>
          <button type="button" onClick={() => setPublic(!isPublic)} className="flex w-full items-center gap-3 rounded-2xl bg-surface-2 p-4 text-left">
            {isPublic ? <Globe className="h-6 w-6 text-brand" /> : <Lock className="h-6 w-6 text-muted" />}
            <span className="flex-1">
              <span className="block text-sm text-muted">Visibility</span>
              <span className="font-semibold">{isPublic ? "Public: others can use this checklist" : "Private"}</span>
            </span>
          </button>
        </div>

        <Button
          block
          size="lg"
          className="mt-5"
          disabled={p === 100}
          onClick={() => {
            complete(c.id);
            toast("Checklist completed. Well done!");
            setTimeout(() => router.push("/my-space/checklists"), 600);
          }}
        >
          <CalendarCheck /> {p === 100 ? "Completed" : "Mark as Complete"}
        </Button>
      </div>
    </Page>
  );
}
