"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Bell, CalendarDays, CalendarPlus, ChevronRight, ClipboardCopy, ListChecks, Plus, Target } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Checkbox, Field, Input, LinkButton, ProgressBar, Select, Tag } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { date } from "@/lib/format";
import { downloadIcs, googleCalendarUrl, shareOrCopyText } from "@/lib/ics";
import { useGuard, useLibrary, useSession, useUI, type Task } from "@/lib/store";

const prioTone = { High: "danger", Medium: "brand", Low: "success" } as const;
const prioRank = { High: 0, Medium: 1, Low: 2 };

export default function TakeAction() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const ep = getEpisode(id);
  const status = useSession((s) => s.status);
  const tasks = useLibrary((s) => s.tasks[id]);
  const ensureTasks = useLibrary((s) => s.ensureTasks);
  const toggleTask = useLibrary((s) => s.toggleTask);
  const addTask = useLibrary((s) => s.addTask);
  const addChecklist = useLibrary((s) => s.addChecklist);
  const addReminder = useLibrary((s) => s.addReminder);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const [sort, setSort] = useState<"due" | "priority">("due");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ title: "", due: "2026-12-15", priority: "Medium" as Task["priority"] });
  const [reminder, setReminder] = useState("1 day before");

  useEffect(() => {
    if (ep) ensureTasks(id, ep.actionPlan.tasks);
  }, [ep, id, ensureTasks]);

  const list = useMemo(() => {
    const l = [...(tasks ?? ep?.actionPlan.tasks.map((t) => ({ ...t, done: false })) ?? [])];
    return l.sort((a, b) => (sort === "due" ? a.due.localeCompare(b.due) : prioRank[a.priority] - prioRank[b.priority]));
  }, [tasks, ep, sort]);
  if (!ep) return <NotFound />;

  const done = list.filter((t) => t.done).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const lastDue = list.map((t) => t.due).sort().at(-1) ?? "2026-12-15";
  const planText = list.map((t) => `${t.done ? "☑" : "☐"} ${t.title} (due ${date(t.due)})`).join("\n");

  return (
    <Page>
      <EpisodeHeader episode={ep} title="Take Action" save={false} />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-4">
        <section className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Target className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-lg font-bold leading-tight">{ep.actionPlan.title}</h2>
              <p className="text-sm text-muted">Turn insights into action</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar value={pct} />
            <span className="text-sm font-bold">{pct}%</span>
          </div>
        </section>

        <div className="mt-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">My Tasks ({list.length})</h2>
          <Select value={sort} onChange={(e) => setSort(e.target.value as "due" | "priority")} aria-label="Sort tasks" compact>
            <option value="due">Sort: Due date</option>
            <option value="priority">Sort: Priority</option>
          </Select>
        </div>
        <ul className="mt-2 divide-y divide-border rounded-2xl bg-surface shadow-[var(--shadow-card)]">
          {list.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <Checkbox checked={t.done} label={t.title} onChange={() => guard("track your tasks", () => toggleTask(id, t.id))} />
              <div className="min-w-0 flex-1">
                <p className={t.done ? "text-muted line-through" : "font-medium"}>{t.title}</p>
                <p className="flex items-center gap-1 text-xs text-muted">
                  <CalendarDays className="h-3.5 w-3.5" /> {date(t.due)}
                </p>
              </div>
              <Tag tone={prioTone[t.priority]}>{t.priority}</Tag>
            </li>
          ))}
        </ul>

        <Link href={`/episode/${id}/guide`} className="mt-4 flex items-center gap-3 rounded-2xl bg-brand-softer p-4">
          <ListChecks className="h-6 w-6 text-brand" />
          <span className="flex-1">
            <span className="block font-bold">{ep.guide.title}</span>
            <span className="text-sm text-muted">Step-by-step checklist from this episode</span>
          </span>
          <ChevronRight className="h-5 w-5 text-subtle" />
        </Link>

        <h2 className="mt-6 text-lg font-bold">Integrate with</h2>
        <div className="mt-2 space-y-3">
          <div className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <CalendarPlus className="h-6 w-6 text-brand" />
              <div>
                <p className="font-bold">Add to Calendar</p>
                <p className="text-sm text-muted">Mark important dates. Works with any calendar app.</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => downloadIcs({ title: ep.actionPlan.title, details: planText, date: lastDue })}>
                Calendar file (.ics)
              </Button>
              <a
                href={googleCalendarUrl({ title: ep.actionPlan.title, details: planText, date: lastDue })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-full border border-brand text-sm font-semibold text-brand"
              >
                Google Calendar
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const r = await shareOrCopyText(ep.actionPlan.title, planText);
              if (r === "copied") toast("Plan copied. Paste it into any notes app.");
            }}
            className="flex w-full items-center gap-3 rounded-2xl bg-surface p-4 text-left shadow-[var(--shadow-card)]"
          >
            <ClipboardCopy className="h-6 w-6 text-brand" />
            <span className="flex-1">
              <span className="block font-bold">Send to a notes app</span>
              <span className="text-sm text-muted">Share or copy this plan as text</span>
            </span>
            <ChevronRight className="h-5 w-5 text-subtle" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Field label="Reminder">
            <div className="relative">
              <Bell className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
              <Select value={reminder} onChange={(e) => setReminder(e.target.value)} className="pl-9">
                <option>1 day before</option>
                <option>2 days before</option>
                <option>1 week before</option>
                <option>None</option>
              </Select>
            </div>
          </Field>
          <Field label="Due Date">
            <Input type="date" value={lastDue} readOnly aria-label="Due date" />
          </Field>
        </div>

        <div className="mt-5 space-y-3">
          <Button block size="lg" onClick={() => guard("add tasks", () => setAdding(true))}>
            <Plus /> Add Task
          </Button>
          {status === "user" ? (
            <Button
              variant="soft"
              block
              onClick={() => {
                const cid = addChecklist({
                  title: ep.actionPlan.title,
                  description: `From “${ep.title}”`,
                  episodeId: id,
                  icon: "target",
                  tint: "blue",
                  due: lastDue,
                  reminder,
                  items: list.map((t) => ({ id: t.id, text: t.title, done: t.done })),
                });
                if (reminder !== "None") addReminder({ title: `Due soon: ${ep.actionPlan.title}`, linkType: "checklist", linkId: cid, date: lastDue, time: "09:00", repeat: "none", via: "push" });
                toast("Saved to My Checklists");
                router.push(`/my-space/checklists/${cid}`);
              }}
            >
              Save plan to My Checklists
            </Button>
          ) : (
            <LinkButton href="/signup" variant="soft" block>
              Sign up to save this plan
            </LinkButton>
          )}
        </div>
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add Task">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.title.trim()) return;
            addTask(id, draft);
            setDraft({ ...draft, title: "" });
            setAdding(false);
            toast("Task added");
          }}
        >
          <Field label="Task" required>
            <Input autoFocus value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Interview 3 more users" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Due date">
              <Input type="date" value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} />
            </Field>
            <Field label="Priority">
              <Select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value as Task["priority"] })}>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </Select>
            </Field>
          </div>
          <Button type="submit" block size="lg" disabled={!draft.title.trim()}>
            Add Task
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}
