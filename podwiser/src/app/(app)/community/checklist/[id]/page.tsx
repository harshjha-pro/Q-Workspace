"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Bookmark, Lightbulb, MoreVertical, Users } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Checkbox, Cover, IconButton, ProgressBar } from "@/components/ui";
import { publicChecklists } from "@/data/community";
import { communityUsers } from "@/data/people";
import { compact } from "@/lib/format";
import { useGuard, useLibrary, useUI } from "@/lib/store";

export default function PublicChecklist() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const c = publicChecklists.find((x) => x.id === id);
  const [done, setDone] = useState<number[]>([0]);
  const [menu, setMenu] = useState(false);
  const addChecklist = useLibrary((s) => s.addChecklist);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const openReport = useUI((s) => s.openReport);
  if (!c) return <NotFound what="checklist" />;
  const owner = communityUsers.find((u) => u.handle === c.by);

  return (
    <Page>
      <Header
        title="Public Checklist"
        actions={
          <IconButton label="More options" onClick={() => setMenu(true)}>
            <MoreVertical />
          </IconButton>
        }
      />
      <div className="px-5 pt-3">
        <div className="flex gap-4">
          <Cover art={{ palette: "forest", icon: "rocket" }} className="h-24 w-24" iconClass="h-10 w-10" />
          <div>
            <h1 className="text-xl font-extrabold leading-tight">{c.title}</h1>
            {owner && (
              <Link href={`/u/${owner.handle}`} className="text-sm font-semibold text-brand">
                by {owner.name}
              </Link>
            )}
            <p className="mt-1 text-sm text-muted">{c.description}</p>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Users className="h-4 w-4" /> {compact(c.uses)} uses · {compact(c.saves)} saves
        </p>
        <Button
          block
          size="lg"
          className="mt-4"
          onClick={() =>
            guard("save checklists", () => {
              const cid = addChecklist({ title: c.title, description: c.description, episodeId: c.episodeId, icon: "rocket", tint: "blue", items: c.items.map((text, i) => ({ id: `i${i}`, text, done: done.includes(i) })) });
              toast("Saved to My Checklists");
              router.push(`/my-space/checklists/${cid}`);
            })
          }
        >
          <Bookmark /> Save Checklist
        </Button>
        <div className="mt-6 flex items-center justify-between">
          <h2 className="font-bold">Checklist Items ({c.items.length})</h2>
          <span className="text-sm text-muted">
            {done.length} / {c.items.length} completed
          </span>
        </div>
        <ProgressBar value={(done.length / c.items.length) * 100} className="mt-2" />
        <ul className="mt-3 space-y-1">
          {c.items.map((it, i) => (
            <li key={it} className="flex items-center gap-3 py-2">
              <Checkbox checked={done.includes(i)} label={it} onChange={() => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]))} />
              <span className={done.includes(i) ? "text-muted line-through" : ""}>{it}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-3 rounded-2xl bg-brand-softer p-4">
          <Lightbulb className="h-6 w-6 text-[var(--tint-amber-fg)]" />
          <div>
            <p className="font-bold">Pro Tip</p>
            <p className="text-sm text-muted">{c.tip}</p>
          </div>
        </div>
      </div>
      <Sheet open={menu} onClose={() => setMenu(false)} title="Checklist options">
        <Button variant="soft" block onClick={() => (openReport("content"), setMenu(false))}>
          Report checklist
        </Button>
      </Sheet>
    </Page>
  );
}
