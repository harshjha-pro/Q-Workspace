"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bell, FileWarning, Wallet, Megaphone, Activity, UserCheck, Clock, CheckCheck, type LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import type { Notification, NotifKind } from "@/lib/store/types";
import { Btn, Empty, IconTile, Tabs, ago, type Tone } from "./ui";

const KIND: Record<NotifKind, { icon: LucideIcon; tone: Tone; en: string; hi: string }> = {
  stage: { icon: Activity, tone: "blue", en: "Stage updates", hi: "चरण अपडेट" },
  doc_request: { icon: FileWarning, tone: "orange", en: "Documents", hi: "दस्तावेज़" },
  settlement: { icon: Wallet, tone: "green", en: "Settlements", hi: "सेटलमेंट" },
  payment: { icon: Wallet, tone: "green", en: "Payments", hi: "भुगतान" },
  announcement: { icon: Megaphone, tone: "purple", en: "Announcements", hi: "घोषणाएँ" },
  partner: { icon: UserCheck, tone: "blue", en: "Partner activity", hi: "पार्टनर गतिविधि" },
  delay: { icon: Clock, tone: "red", en: "Delays", hi: "देरी" },
  approval: { icon: UserCheck, tone: "orange", en: "Approvals", hi: "अनुमोदन" },
};

/** Notifications visible to the signed-in user (own, own centre, or admin broadcast). */
export function useMyNotifications() {
  const { db, me } = useStore();
  return useMemo(() => {
    if (!me) return [];
    const admin = me.role === "admin_owner" || me.role === "admin_staff";
    return db.notifications.filter((n) => n.to.userId === me.id || (!!me.partnerId && n.to.partnerId === me.partnerId) || (admin && n.to.admin));
  }, [db.notifications, me]);
}

function dayBucket(t: number, L: (e: string, h?: string) => string) {
  const d = new Date(t + 330 * 60000).toISOString().slice(0, 10);
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const y = new Date(Date.now() - 86400e3 + 330 * 60000).toISOString().slice(0, 10);
  if (d === today) return L("Today", "आज");
  if (d === y) return L("Yesterday", "कल");
  return new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
}

/** Screens 53 / 125 – All and Needs Action, grouped by date, filterable by type. */
export function NotificationCentre() {
  const L = useL();
  const { me, act } = useStore();
  const all = useMyNotifications();
  const [tab, setTab] = useState<"all" | "action">("all");
  const [kind, setKind] = useState<NotifKind | "any">("any");
  const list = all.filter((n) => (tab === "all" || n.needsAction) && (kind === "any" || n.kind === kind));
  const unread = all.filter((n) => !n.readBy.includes(me!.id));
  const groups = new Map<string, Notification[]>();
  for (const n of list.slice(0, 150)) {
    const k = dayBucket(n.at, L);
    groups.set(k, [...(groups.get(k) ?? []), n]);
  }
  const kinds = [...new Set(all.map((n) => n.kind))];
  return (
    <>
      <Tabs value={tab} onChange={setTab} options={[{ value: "all", label: `${L("All", "सभी")} (${all.length})` }, { value: "action", label: `${L("Needs Action", "कार्रवाई ज़रूरी")} (${all.filter((n) => n.needsAction).length})` }]} />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
        {(["any", ...kinds] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`shrink-0 rounded-full border px-3 py-1 text-xs ${kind === k ? "border-navy bg-navy text-white" : "border-line bg-white"}`}>
            {k === "any" ? L("All types", "सभी प्रकार") : L(KIND[k].en, KIND[k].hi)}
          </button>
        ))}
      </div>
      {unread.length ? <Btn variant="ghost" icon={CheckCheck} className="self-end" onClick={() => act.markRead(unread.map((n) => n.id))}>{L("Mark all as read", "सभी पढ़ा हुआ करें")} ({unread.length})</Btn> : null}
      {!list.length ? <Empty icon={Bell} title={L("No notifications", "कोई सूचना नहीं")} /> : null}
      {[...groups.entries()].map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{day}</h2>
          <div className="card divide-y divide-line overflow-hidden p-0">
            {items.map((n) => {
              const k = KIND[n.kind];
              const isUnread = !n.readBy.includes(me!.id);
              return (
                <Link key={n.id} href={n.url} onClick={() => act.markRead([n.id])} className={`flex gap-3 px-4 py-3 hover:bg-canvas ${isUnread ? "bg-sky/50" : ""}`} data-testid="notif">
                  <IconTile icon={k.icon} tone={k.tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-sm ${isUnread ? "font-bold" : "font-medium"}`}>{n.title}</span>
                      <span className="shrink-0 text-[11px] text-muted">{ago(n.at)}</span>
                    </div>
                    <div className="text-xs text-muted">{n.body}</div>
                    {n.needsAction ? <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-800">{L("Action needed", "कार्रवाई ज़रूरी")}</span> : null}
                  </div>
                  {isUnread ? <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue" aria-label="unread" /> : null}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
