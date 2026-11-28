import { episodes } from "@/data/episodes";

export function findTakeaway(id: string) {
  for (const e of episodes) {
    const t = e.takeaways.find((x) => x.id === id);
    if (t) return { takeaway: t, episode: e };
  }
  return null;
}

export function findResource(id: string) {
  for (const e of episodes) {
    const r = e.resources.find((x) => x.id === id);
    if (r) return { resource: r, episode: e };
  }
  return null;
}

/** "2026-11-28T08:00" -> "2h ago" relative to a fixed prototype "now" when the date is in the future. */
export function ago(iso: string) {
  const then = new Date(iso).getTime();
  const diff = Math.max(0, Date.now() - then);
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
