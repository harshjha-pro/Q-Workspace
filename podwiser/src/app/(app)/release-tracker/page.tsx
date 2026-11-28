"use client";

import { Bell } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow } from "@/components/episode";
import { IconLink, Section, Toggle } from "@/components/ui";
import { episodes, published } from "@/data/episodes";
import { date } from "@/lib/format";
import { useGuard, useLibrary, useSession, useUI } from "@/lib/store";

/** Upcoming episodes from followed guests and channels, with a per-episode "Remind me". */
export default function ReleaseTracker() {
  const follows = useSession((s) => s.follows);
  const reminders = useLibrary((s) => s.reminders);
  const addReminder = useLibrary((s) => s.addReminder);
  const removeReminder = useLibrary((s) => s.removeReminder);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const followed = (e: (typeof episodes)[number]) => follows.includes(`channel:${e.channelId}`) || e.guestIds.some((g) => follows.includes(`person:${g}`));
  const upcoming = episodes.filter((e) => e.upcoming);
  const recent = published.filter(followed).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 5);

  return (
    <Page>
      <Header
        title="Release Tracker"
        actions={
          <IconLink href="/notifications" label="Notifications">
            <Bell />
          </IconLink>
        }
      />
      <div className="px-5">
        <Section title="Upcoming Episodes">
          <ul className="space-y-3">
            {upcoming.map((e) => {
              const r = reminders.find((x) => x.linkId === e.id && x.linkType === "episode");
              return (
                <li key={e.id} className="rounded-2xl bg-surface px-3 shadow-[var(--shadow-card)]">
                  <EpisodeRow
                    episode={e}
                    meta={<>Releases {date(e.publishedAt)} · {e.durationMin} min</>}
                    right={
                      <label className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted">
                        <Toggle
                          checked={!!r}
                          label={`Remind me when ${e.title} is released`}
                          onChange={(v) =>
                            guard("get release reminders", () => {
                              if (v) addReminder({ title: `New episode: ${e.title}`, linkType: "episode", linkId: e.id, date: e.publishedAt, time: "09:00", repeat: "none", via: "push" });
                              else if (r) removeReminder(r.id);
                              toast(v ? "We'll remind you on release day" : "Reminder removed");
                            })
                          }
                        />
                        Remind me
                      </label>
                    }
                  />
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-subtle">Release dates come from each show&apos;s published schedule. Where the source is still open (plan §9), editors enter them.</p>
        </Section>
        <Section title="Recent Episodes" href="/notifications/channels">
          <div className="divide-y divide-border">
            {recent.map((e) => (
              <EpisodeRow key={e.id} episode={e} />
            ))}
          </div>
        </Section>
      </div>
    </Page>
  );
}
