"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, BellRing, CalendarClock, CheckCircle2, Radio, Settings, Users } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Avatar, Button, Cover, Empty, IconLink, LinkButton, PillTabs } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { notifications, type NotificationItem } from "@/data/notifications";
import { channels, people } from "@/data/people";
import { cn } from "@/lib/format";
import { requestPush } from "@/lib/push";
import { useLibrary, useSession, useUI } from "@/lib/store";

function Thumb({ n }: { n: NotificationItem }) {
  if (n.kind === "guest" && n.personId) {
    const p = people.find((x) => x.id === n.personId)!;
    return <Avatar name={p.name} tint={p.tint} size={48} />;
  }
  if (n.kind === "reminder")
    return (
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
        <CheckCircle2 className="h-6 w-6" />
      </span>
    );
  const ep = n.episodeId ? getEpisode(n.episodeId) : undefined;
  const ch = channels.find((c) => c.id === n.channelId);
  const art = ep?.cover ?? ch?.cover;
  return art ? <Cover art={art} className="h-12 w-12" rounded="rounded-xl" iconClass="h-6 w-6" /> : <Bell className="h-6 w-6" />;
}

export default function NotificationCentre() {
  const read = useLibrary((s) => s.readNotifications);
  const markRead = useLibrary((s) => s.markRead);
  const status = useSession((s) => s.status);
  const permission = useSession((s) => s.settings.pushPermission);
  const setSetting = useSession((s) => s.setSetting);
  const toast = useUI((s) => s.toast);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const unread = notifications.filter((n) => !read.includes(n.id));
  const list = tab === "unread" ? unread : notifications;

  if (status !== "user")
    return (
      <Page>
        <Header title="Notifications" />
        <Empty icon="sparkles" title="Stay in the loop" action={<LinkButton href="/signup">Create a free account</LinkButton>}>
          Follow guests, channels and topics to get notified about new episodes.
        </Empty>
      </Page>
    );

  return (
    <Page>
      <Header
        title="Notifications"
        actions={
          <IconLink href="/settings/notifications" label="Notification preferences">
            <Settings />
          </IconLink>
        }
      />
      <div className="px-5 pt-3">
        {permission !== "granted" && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-brand-softer p-3">
            <BellRing className="h-6 w-6 text-brand" />
            <p className="flex-1 text-sm">Turn on push notifications so you don&apos;t miss new episodes.</p>
            <Button
              size="sm"
              onClick={async () => {
                const r = await requestPush();
                if (r === "needsInstall") {
                  toast("On iPhone, add Podwiser to your Home Screen first");
                  return;
                }
                setSetting("pushPermission", r === "granted" ? "granted" : r === "denied" ? "denied" : r === "unsupported" ? "unsupported" : "default");
                toast(r === "granted" ? "Notifications on" : "Notifications not enabled");
              }}
            >
              Turn on
            </Button>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <PillTabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "all", label: `All (${notifications.length})` },
              { value: "unread", label: `Unread (${unread.length})` },
            ]}
          />
          {unread.length > 0 && (
            <button type="button" className="shrink-0 text-sm font-semibold text-brand" onClick={() => markRead(notifications.map((n) => n.id))}>
              Mark all read
            </button>
          )}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs font-semibold">
          {[
            { href: "/notifications/guests", label: "Guests", icon: Users },
            { href: "/notifications/channels", label: "Channels", icon: Radio },
            { href: "/reminders", label: "Reminders", icon: CalendarClock },
            { href: "/release-tracker", label: "Upcoming", icon: Bell },
          ].map(({ href, label, icon: I }) => (
            <Link key={href} href={href} className="flex flex-col items-center gap-1 rounded-2xl bg-surface py-3 shadow-[var(--shadow-card)]">
              <I className="h-5 w-5 text-brand" /> {label}
            </Link>
          ))}
        </div>
        {list.length === 0 && <Empty title="You're all caught up" />}
        {(["Today", "Earlier"] as const).map((g) => {
          const items = list.filter((n) => n.group === g);
          if (!items.length) return null;
          return (
            <section key={g} className="mt-5">
              <h2 className="mb-1 font-bold">{g}</h2>
              <ul>
                {items.map((n) => {
                  const isUnread = !read.includes(n.id);
                  return (
                    <li key={n.id}>
                      <Link href={n.href} onClick={() => markRead([n.id])} className={cn("-mx-2 flex items-start gap-3 rounded-2xl px-2 py-3", isUnread && "bg-brand-softer")}>
                        <Thumb n={n} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-bold">{n.title}</span>
                            <span className="shrink-0 text-xs text-subtle">{n.ago}</span>
                          </span>
                          <span className="block text-sm text-muted">{n.body}</span>
                        </span>
                        {isUnread && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
