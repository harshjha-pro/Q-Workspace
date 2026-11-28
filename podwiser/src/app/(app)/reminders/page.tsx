"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, CalendarDays, Clock, Plus, Target, Trash2, ChevronRight, CheckSquare } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Empty, IconButton, IconLink, LinkButton, Toggle } from "@/components/ui";
import { date } from "@/lib/format";
import { useLibrary } from "@/lib/store";

const icon = { episode: BookOpen, checklist: CheckSquare, goal: Target };
const tone = { episode: "bg-[var(--tint-purple-bg)] text-[var(--tint-purple-fg)]", checklist: "bg-brand-soft text-brand", goal: "bg-success-soft text-success" };

function when(d: string, t: string) {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const label = d === today ? "Today" : d === tomorrow ? "Tomorrow" : date(d, { year: false });
  const [h, m] = t.split(":").map(Number);
  return `${label} · ${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export default function Reminders() {
  const reminders = useLibrary((s) => s.reminders);
  const toggleReminder = useLibrary((s) => s.toggleReminder);
  const removeReminder = useLibrary((s) => s.removeReminder);
  const [showPast, setShowPast] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = reminders.filter((r) => r.date >= today || r.repeat !== "none").sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const past = reminders.filter((r) => r.date < today && r.repeat === "none");

  const Row = ({ r }: { r: (typeof reminders)[number] }) => {
    const I = icon[r.linkType];
    return (
      <li className="flex items-center gap-3 py-3">
        <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone[r.linkType]}`}>
          <I className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{r.title}</span>
          <span className="flex items-center gap-1 text-sm text-muted">
            <Clock className="h-3.5 w-3.5" /> {when(r.date, r.time)}
            {r.repeat !== "none" && ` · ${r.repeat}`}
          </span>
        </span>
        <Toggle checked={r.enabled} onChange={() => toggleReminder(r.id)} label={`Reminder ${r.title}`} />
        <IconButton label={`Delete reminder ${r.title}`} className="h-8 w-8" onClick={() => removeReminder(r.id)}>
          <Trash2 className="text-muted" />
        </IconButton>
      </li>
    );
  };

  return (
    <Page>
      <Header
        title="Reminders"
        actions={
          <IconLink href="/reminders/new" label="Create reminder">
            <CalendarDays />
          </IconLink>
        }
      />
      <div className="px-5 pt-3">
        <h2 className="font-bold">Upcoming Reminders</h2>
        {upcoming.length === 0 ? <Empty title="No reminders" /> : <ul className="divide-y divide-border">{upcoming.map((r) => <Row key={r.id} r={r} />)}</ul>}
        <button type="button" onClick={() => setShowPast(!showPast)} className="mt-4 flex w-full items-center justify-between border-t border-border py-4 font-bold">
          Past Reminders ({past.length}) <ChevronRight className={`h-5 w-5 text-subtle transition ${showPast ? "rotate-90" : ""}`} />
        </button>
        {showPast && <ul className="divide-y divide-border opacity-70">{past.map((r) => <Row key={r.id} r={r} />)}</ul>}
        <LinkButton href="/reminders/new" block size="lg" className="mt-6">
          <Plus /> Add Reminder
        </LinkButton>
        <p className="mt-3 text-center text-xs text-subtle">
          Reminders are delivered by push or email. Manage channels in{" "}
          <Link href="/settings/notifications" className="font-semibold text-brand">
            Notification Preferences
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
