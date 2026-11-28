"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, CheckCircle2, Compass, FileText, Flag, GraduationCap, Library, Trophy } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound, ShareButton } from "@/components/episode";
import { FollowButton } from "@/components/people";
import { Avatar, PillTabs, tintClass } from "@/components/ui";
import { badges, publicChecklists, publicCollections } from "@/data/community";
import { communityUsers } from "@/data/people";
import { cn } from "@/lib/format";
import { useUI } from "@/lib/store";

type Tab = "activity" | "collections" | "checklists";
const badgeIcon = { compass: Compass, graduation: GraduationCap, trophy: Trophy } as const;

export default function UserProfile() {
  const { handle } = useParams<{ handle: string }>();
  const u = communityUsers.find((x) => x.handle === handle);
  const [tab, setTab] = useState<Tab>("activity");
  const openReport = useUI((s) => s.openReport);
  if (!u) return <NotFound what="profile" />;
  const cols = publicCollections.filter((c) => c.by === handle);
  const cls = publicChecklists.filter((c) => c.by === handle);

  return (
    <Page>
      <Header title="" variant="plain" actions={<ShareButton title={u.name} subtitle={u.tagline} url={`/u/${handle}`} />} />
      <div className="px-5">
        <div className="flex flex-col items-center text-center">
          <Avatar name={u.name} tint={u.tint} size={96} />
          <h1 className="mt-3 flex items-center gap-1.5 text-2xl font-extrabold">
            {u.name} {u.verified && <BadgeCheck className="h-6 w-6 fill-brand text-white" aria-label="Verified" />}
          </h1>
          <p className="text-sm text-muted">{u.tagline} · Podwiser member since 2024</p>
          <FollowButton followKey={`user:${handle}`} name={u.name} className="mt-4 w-44" />
          <div className="mt-5 grid w-full grid-cols-3">
            {[
              [u.followers, "Followers"],
              [u.following, "Following"],
              [u.collections, "Collections"],
            ].map(([n, l]) => (
              <div key={l}>
                <p className="text-xl font-extrabold">{n}</p>
                <p className="text-xs text-muted">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <PillTabs
          className="mt-6"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "activity", label: "Activity" },
            { value: "collections", label: "Collections" },
            { value: "checklists", label: "Checklists" },
          ]}
        />
        {tab === "activity" && (
          <ul className="mt-4 space-y-3">
            {[
              { icon: Library, text: "Saved a collection", sub: "Productivity Insights", ago: "2h ago" },
              { icon: CheckCircle2, text: "Completed a checklist", sub: "Startup Validation", ago: "1d ago" },
              { icon: FileText, text: "Added a note", sub: "The Psychology of Decisions", ago: "1d ago" },
            ].map((a) => (
              <li key={a.text} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <a.icon className="h-8 w-8 rounded-lg bg-brand-soft p-1.5 text-brand" />
                <span>
                  <span className="block font-semibold">{a.text}</span>
                  <span className="text-sm text-muted">
                    {a.sub} · {a.ago}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {tab === "collections" && (
          <ul className="mt-4 space-y-2">
            {cols.length === 0 && <li className="text-muted">No public collections yet.</li>}
            {cols.map((c) => (
              <li key={c.id}>
                <Link href={`/community/collection/${c.id}`} className="block rounded-2xl bg-surface p-3 font-semibold shadow-[var(--shadow-card)]">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {tab === "checklists" && (
          <ul className="mt-4 space-y-2">
            {cls.length === 0 && <li className="text-muted">No public checklists yet.</li>}
            {cls.map((c) => (
              <li key={c.id}>
                <Link href={`/community/checklist/${c.id}`} className="block rounded-2xl bg-surface p-3 font-semibold shadow-[var(--shadow-card)]">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <h2 className="mt-6 font-bold">Badges</h2>
        <ul className="mt-3 grid grid-cols-3 gap-3">
          {badges.map((b) => {
            const I = badgeIcon[b.icon as keyof typeof badgeIcon];
            return (
              <li key={b.id} className="flex flex-col items-center gap-1 text-center" title={b.rule}>
                <span className={cn("inline-flex h-14 w-14 items-center justify-center rounded-full", tintClass[b.tint])}>
                  <I className="h-7 w-7" />
                </span>
                <span className="text-sm font-semibold">{b.name}</span>
                <span className="text-[11px] leading-tight text-subtle">{b.rule}</span>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => openReport("content")} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted">
          <Flag className="h-4 w-4" /> Report or block this user
        </button>
      </div>
    </Page>
  );
}
