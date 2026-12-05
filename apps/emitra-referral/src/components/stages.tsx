"use client";

import type { DB, Referral } from "@/lib/store/types";
import { Timeline, fmtDateTime, type TimelineItem } from "./ui";

/** Vertical stage timeline for a referral (screen 27; also admin). */
export function stageItems(db: DB, r: Referral): TimelineItem[] {
  const s = db.services.find((x) => x.id === r.lines[0].serviceId);
  if (!s) return [];
  const done = ["completed", "commission_confirmed", "settled"].includes(r.status);
  const items: TimelineItem[] = s.stages.map((st, i) => {
    const ev = [...r.stageHistory].reverse().find((h) => h.stageIndex === i);
    const state: TimelineItem["state"] = done || i < r.stageIndex ? "done" : i === r.stageIndex && r.status !== "rejected" && r.status !== "cancelled" ? (r.status === "submitted" && i === 0 ? "done" : "current") : "todo";
    return { title: st.customerLabel, sub: ev ? fmtDateTime(ev.at) : state === "current" ? "In progress" : undefined, state };
  });
  if (r.status === "submitted" && items[1]) items[1] = { ...items[1], state: "current", sub: "Waiting for review" };
  if (done) items.push({ title: "Completed", sub: r.completedAt ? fmtDateTime(r.completedAt) : undefined, state: "done" });
  if (r.status === "rejected") items.push({ title: "Rejected", sub: r.rejectionReason, state: "bad" });
  if (r.status === "cancelled") items.push({ title: "Cancelled", sub: r.cancelReason, state: "bad" });
  if (r.status === "needs_action") items.splice(r.stageIndex + 1, 0, { title: "Waiting for your documents", sub: r.docRequests.find((q) => !q.resolvedAt)?.reason, state: "bad" });
  return items;
}

export function StageTimeline({ db, r }: { db: DB; r: Referral }) {
  return <Timeline items={stageItems(db, r)} />;
}
