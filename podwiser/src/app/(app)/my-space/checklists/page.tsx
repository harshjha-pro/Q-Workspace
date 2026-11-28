"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronRight, Lightbulb, Plus } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { MoreButton } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Empty, Field, IconTile, Input, PillTabs, ProgressBar, Textarea } from "@/components/ui";
import { date } from "@/lib/format";
import { useLibrary, useUI, type Checklist } from "@/lib/store";

type Tab = "all" | "active" | "done";
const pct = (c: Checklist) => (c.items.length ? Math.round((c.items.filter((i) => i.done).length / c.items.length) * 100) : 0);

export default function MyChecklists() {
  const router = useRouter();
  const { checklists, addChecklist, removeChecklist } = useLibrary();
  const toast = useUI((s) => s.toast);
  const [tab, setTab] = useState<Tab>("all");
  const [creating, setCreating] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [draft, setDraft] = useState({ title: "", items: "" });
  const active = checklists.filter((c) => pct(c) < 100);
  const done = checklists.filter((c) => pct(c) === 100);
  const list = tab === "active" ? active : tab === "done" ? done : checklists;

  return (
    <Page>
      <Header title="My Checklists" />
      <div className="px-5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">My Checklists</h1>
            <p className="text-muted">Turn insights into action</p>
          </div>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus /> New Checklist
          </Button>
        </div>
        <PillTabs
          className="mt-4"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "all", label: `All (${checklists.length})` },
            { value: "active", label: `Active (${active.length})` },
            { value: "done", label: `Completed (${done.length})` },
          ]}
        />
        {list.length === 0 && <Empty icon="check" title="No checklists here" />}
        <ul className="mt-4 space-y-3">
          {list.map((c) => {
            const p = pct(c);
            return (
              <li key={c.id} className="relative flex items-center gap-3 rounded-2xl bg-surface p-3.5 shadow-[var(--shadow-card)]">
                <IconTile icon={c.icon} tint={c.tint} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/my-space/checklists/${c.id}`} className="font-bold leading-snug after:absolute after:inset-0">
                      {c.title}
                    </Link>
                    <span className="relative z-10 -mr-2 -mt-1">{p === 100 ? <CheckCircle2 className="m-1.5 h-6 w-6 fill-success text-white" /> : <MoreButton onClick={() => setMenu(c.id)} />}</span>
                  </div>
                  <p className="text-sm text-muted">
                    {c.items.length} tasks · {p === 100 ? "Completed" : c.due ? `Due ${date(c.due, { year: false })}` : "No due date"}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <ProgressBar value={p} tone={p === 100 ? "success" : "brand"} />
                    <span className="w-9 text-right text-xs font-bold">{p}%</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Link href="/my-space/goals" className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-softer p-4">
          <Lightbulb className="h-8 w-8 text-[var(--tint-amber-fg)]" />
          <span className="flex-1">
            <span className="block font-bold">Stay on Track!</span>
            <span className="text-sm text-muted">Set a monthly goal and turn knowledge into action.</span>
          </span>
          <ChevronRight className="h-5 w-5 text-subtle" />
        </Link>
      </div>

      <Sheet open={creating} onClose={() => setCreating(false)} title="New Checklist">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const items = draft.items.split("\n").map((x) => x.trim()).filter(Boolean);
            if (!draft.title.trim() || !items.length) return;
            const id = addChecklist({ title: draft.title.trim(), description: "My own checklist", icon: "check", tint: "teal", items: items.map((text, i) => ({ id: `i${i}`, text, done: false })) });
            setDraft({ title: "", items: "" });
            setCreating(false);
            router.push(`/my-space/checklists/${id}`);
          }}
        >
          <Field label="Title" required>
            <Input autoFocus value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Morning routine" />
          </Field>
          <Field label="Items" hint="One item per line" required>
            <Textarea value={draft.items} onChange={(e) => setDraft({ ...draft, items: e.target.value })} placeholder={"Walk 20 minutes\nRead 10 pages"} />
          </Field>
          <Button type="submit" block size="lg">
            Create Checklist
          </Button>
        </form>
      </Sheet>
      <Sheet open={!!menu} onClose={() => setMenu(null)} title="Checklist">
        <Button
          variant="ghost"
          block
          className="text-danger"
          onClick={() => {
            if (menu) removeChecklist(menu);
            toast("Checklist deleted");
            setMenu(null);
          }}
        >
          Delete checklist
        </Button>
      </Sheet>
    </Page>
  );
}
