"use client";

import { useState } from "react";
import { Plus, Target, Trash2 } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Sheet } from "@/components/sheets";
import { Button, Empty, Field, IconButton, Input, ProgressBar, Select } from "@/components/ui";
import { useLibrary, useUI, type Goal } from "@/lib/store";

/** Goals: a screen the designs referenced (Quick Access) but never drew. */
export default function Goals() {
  const lib = useLibrary();
  const toast = useUI((s) => s.toast);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<Goal, "id">>({ title: "", target: 5, unit: "episodes", period: "month" });

  const progress = (g: Goal) => {
    const n = {
      episodes: lib.history.length,
      takeaways: lib.savedTakeaways.length,
      checklists: lib.checklists.filter((c) => c.items.length && c.items.every((i) => i.done)).length,
      minutes: lib.history.reduce((a, h) => a + h.minutes, 0),
    }[g.unit];
    return Math.min(n, g.target);
  };

  return (
    <Page>
      <Header
        title="Learning Goals"
        actions={
          <IconButton label="Add goal" onClick={() => setAdding(true)}>
            <Plus />
          </IconButton>
        }
      />
      <div className="px-5 pt-4">
        <p className="text-muted">Small, measurable goals keep learning going. Progress updates automatically from your activity.</p>
        {lib.goals.length === 0 && <Empty icon="target" title="No goals yet" />}
        <ul className="mt-4 space-y-3">
          {lib.goals.map((g) => {
            const n = progress(g);
            const pct = (n / g.target) * 100;
            return (
              <li key={g.id} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Target className="h-6 w-6" />
                  </span>
                  <div className="flex-1">
                    <p className="font-bold">{g.title}</p>
                    <p className="text-sm text-muted">
                      {n} of {g.target} {g.unit} this {g.period}
                    </p>
                  </div>
                  <IconButton label={`Delete goal ${g.title}`} onClick={() => lib.removeGoal(g.id)}>
                    <Trash2 className="text-muted" />
                  </IconButton>
                </div>
                <ProgressBar value={pct} className="mt-3" tone={pct >= 100 ? "success" : "brand"} />
              </li>
            );
          })}
        </ul>
        <Button variant="outline" block size="lg" className="mt-5" onClick={() => setAdding(true)}>
          <Plus /> New Goal
        </Button>
      </div>
      <Sheet open={adding} onClose={() => setAdding(false)} title="New Goal">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            lib.addGoal({ ...draft, title: draft.title.trim() || `${draft.target} ${draft.unit} a ${draft.period}` });
            setAdding(false);
            toast("Goal added");
          }}
        >
          <Field label="Goal name">
            <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Finish the AI path" />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Target">
              <Input type="number" min={1} value={draft.target} onChange={(e) => setDraft({ ...draft, target: Math.max(1, Number(e.target.value)) })} />
            </Field>
            <Field label="Of">
              <Select value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value as Goal["unit"] })}>
                <option value="episodes">episodes</option>
                <option value="takeaways">takeaways</option>
                <option value="checklists">checklists</option>
                <option value="minutes">minutes</option>
              </Select>
            </Field>
            <Field label="Per">
              <Select value={draft.period} onChange={(e) => setDraft({ ...draft, period: e.target.value as Goal["period"] })}>
                <option value="week">week</option>
                <option value="month">month</option>
              </Select>
            </Field>
          </div>
          <Button type="submit" block size="lg">
            Add Goal
          </Button>
        </form>
      </Sheet>
    </Page>
  );
}
