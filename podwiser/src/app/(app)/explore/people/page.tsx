"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { FollowButton } from "@/components/people";
import { Avatar, Cover } from "@/components/ui";
import { published } from "@/data/episodes";
import { channels, people } from "@/data/people";
import { compact } from "@/lib/format";

/** Browse by guest, host, channel or podcast (a gap in the designs, plan §5.2). */
export default function GuestsAndShows() {
  const count = (id: string) => published.filter((e) => e.guestIds.includes(id) || e.hostIds.includes(id)).length;
  return (
    <Page>
      <Header title="Guests & Shows" />
      <section className="px-5 pt-4">
        <h2 className="text-[1.4rem] font-extrabold tracking-tight">Guests & Hosts</h2>
        <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5">
          {people.map((p) => (
            <Link key={p.id} href={`/people/${p.id}`} className="text-center">
              <Avatar name={p.name} tint={p.tint} size={96} className="mx-auto" />
              <p className="mt-2 flex items-center justify-center gap-1 truncate text-sm font-bold">
                <span className="truncate">{p.name}</span>
                {p.verified && <BadgeCheck className="h-4 w-4 shrink-0 fill-brand text-white" />}
              </p>
              <p className="truncate text-xs text-muted">{count(p.id) ? `${count(p.id)} episode${count(p.id) === 1 ? "" : "s"}` : p.role}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="mt-8 px-5">
        <h2 className="text-[1.4rem] font-extrabold tracking-tight">Shows</h2>
        <ul className="mt-2 divide-y divide-border">
          {channels.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <Link href={`/channel/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Cover art={c.cover} className="h-14 w-14" rounded="rounded-md" iconClass="h-7 w-7" />
                <span className="min-w-0">
                  <span className="flex items-center gap-1 font-bold">
                    <span className="truncate">{c.name}</span>
                    {c.verified && <BadgeCheck className="h-4 w-4 shrink-0 fill-brand text-white" />}
                  </span>
                  <span className="block truncate text-sm text-muted">{compact(c.followers)} followers</span>
                </span>
              </Link>
              <FollowButton followKey={`channel:${c.id}`} name={c.name} size="sm" />
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
