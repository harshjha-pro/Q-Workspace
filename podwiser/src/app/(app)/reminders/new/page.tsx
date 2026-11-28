"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BookOpen, CalendarDays, Clock, Repeat } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Button, Cover, Field, Input, Select } from "@/components/ui";
import { getEpisode, published } from "@/data/episodes";
import { channelOf } from "@/components/episode";
import { useLibrary, usePlayer, useUI, type Reminder } from "@/lib/store";

export default function CreateReminder() {
  const router = useRouter();
  const current = usePlayer((s) => s.episodeId);
  const checklists = useLibrary((s) => s.checklists);
  const addReminder = useLibrary((s) => s.addReminder);
  const toast = useUI((s) => s.toast);
  const [r, setR] = useState<Omit<Reminder, "id" | "enabled">>({
    title: "Review key takeaways",
    linkType: "episode",
    linkId: current ?? "ai-productivity",
    date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    time: "09:00",
    repeat: "weekly",
    via: "push",
  });
  const ep = r.linkType === "episode" && r.linkId ? getEpisode(r.linkId) : undefined;

  return (
    <Page>
      <Header title="Create Reminder" />
      <form
        className="space-y-4 px-5 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!r.title.trim()) return;
          addReminder(r);
          toast("Reminder saved");
          router.push("/reminders");
        }}
      >
        {ep && (
          <div className="flex items-center gap-3 rounded-2xl bg-brand-softer p-3">
            <Cover art={ep.cover} className="h-14 w-14" rounded="rounded-xl" />
            <div>
              <p className="text-sm text-muted">{channelOf(ep)?.name}</p>
              <p className="font-bold leading-snug">{ep.title}</p>
            </div>
          </div>
        )}
        <Field label="Reminder Title" required>
          <Input value={r.title} onChange={(e) => setR({ ...r, title: e.target.value })} required />
        </Field>
        <Field label="Link to">
          <div className="relative">
            <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <Select value={r.linkType} onChange={(e) => setR({ ...r, linkType: e.target.value as Reminder["linkType"], linkId: e.target.value === "checklist" ? checklists[0]?.id : e.target.value === "episode" ? published[0].id : undefined })} className="pl-11">
              <option value="episode">Episode</option>
              <option value="checklist">Checklist</option>
              <option value="goal">Goal</option>
            </Select>
          </div>
        </Field>
        {r.linkType !== "goal" && (
          <Field label={r.linkType === "episode" ? "Episode" : "Checklist"}>
            <Select value={r.linkId} onChange={(e) => setR({ ...r, linkId: e.target.value })}>
              {r.linkType === "episode"
                ? published.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title}
                    </option>
                  ))
                : checklists.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
            </Select>
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <Input type="date" value={r.date} onChange={(e) => setR({ ...r, date: e.target.value })} className="pl-11" />
            </div>
          </Field>
          <Field label="Time">
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
              <Input type="time" value={r.time} onChange={(e) => setR({ ...r, time: e.target.value })} className="pl-11" />
            </div>
          </Field>
        </div>
        <Field label="Repeat">
          <div className="relative">
            <Repeat className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <Select value={r.repeat} onChange={(e) => setR({ ...r, repeat: e.target.value as Reminder["repeat"] })} className="pl-11">
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
          </div>
        </Field>
        <Field label="Notify me via">
          <div className="relative">
            <Bell className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <Select value={r.via} onChange={(e) => setR({ ...r, via: e.target.value as Reminder["via"] })} className="pl-11">
              <option value="push">Push Notification</option>
              <option value="email">Email</option>
            </Select>
          </div>
        </Field>
        <Button type="submit" block size="lg">
          Save Reminder
        </Button>
      </form>
    </Page>
  );
}
