/**
 * Settlement weeks run Monday–Sunday in India Standard Time (UTC+05:30, no DST).
 * Statements are generated on the Monday after the week ends.
 */
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 86_400_000;

export interface Week {
  /** Inclusive start: Monday 00:00 IST, as a UTC instant. */
  start: Date;
  /** Exclusive end: next Monday 00:00 IST, as a UTC instant. */
  end: Date;
  /** ISO date (YYYY-MM-DD) of the Monday, IST. */
  key: string;
}

export function weekOf(instant: Date): Week {
  const istMs = instant.getTime() + IST_OFFSET_MS;
  const istMidnight = Math.floor(istMs / DAY_MS) * DAY_MS;
  const dow = new Date(istMidnight).getUTCDay(); // 0 = Sunday
  const daysSinceMonday = (dow + 6) % 7;
  const mondayIst = istMidnight - daysSinceMonday * DAY_MS;
  const start = new Date(mondayIst - IST_OFFSET_MS);
  const end = new Date(start.getTime() + 7 * DAY_MS);
  return { start, end, key: new Date(mondayIst).toISOString().slice(0, 10) };
}

export function previousWeek(w: Week): Week {
  return weekOf(new Date(w.start.getTime() - 1));
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

export function inWeek(instant: Date, w: Week): boolean {
  return instant >= w.start && instant < w.end;
}
