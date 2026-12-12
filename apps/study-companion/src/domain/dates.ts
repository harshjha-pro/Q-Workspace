import type { ISODate } from './types';

/**
 * Calendar helpers that work only on local calendar dates (YYYY-MM-DD).
 * Arithmetic is done in UTC on the date parts, so no time zone or DST shift
 * can ever move a plan day.
 */

export const PLAN_TIME_ZONE = 'Asia/Kolkata';

const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isISODate(s: unknown): s is ISODate {
  if (typeof s !== 'string') return false;
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

function toUTC(date: ISODate): Date {
  const m = ISO_RE.exec(date);
  if (!m) throw new Error(`Not a calendar date: ${date}`);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
}

function fromUTC(d: Date): ISODate {
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const da = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

export function addDays(date: ISODate, n: number): ISODate {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: ISODate): number {
  return toUTC(date).getUTCDay();
}

/** Whole days from a to b (b − a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

/** Monday of the week containing the date (weeks start on Monday). */
export function startOfWeek(date: ISODate): ISODate {
  const dow = dayOfWeek(date);
  return addDays(date, dow === 0 ? -6 : 1 - dow);
}

/** The Sunday on or before the date (a moved test belongs to that Sunday). */
export function sundayOnOrBefore(date: ISODate): ISODate {
  return addDays(date, -dayOfWeek(date));
}

/** Today's calendar date in the plan's time zone. */
export function todayISO(now: Date = new Date(), timeZone: string = PLAN_TIME_ZONE): ISODate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** "Wed 2 Dec" */
export function formatShort(date: ISODate): string {
  const d = toUTC(date);
  return `${DOW_SHORT[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`;
}

/** "Tue, 2 Dec 2026" */
export function formatLong(date: ISODate): string {
  const d = toUTC(date);
  return `${DOW_SHORT[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "2 Dec 2026" */
export function formatDayMonthYear(date: ISODate): string {
  const d = toUTC(date);
  return `${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "30 Nov – 6 Dec 2026" */
export function formatRange(a: ISODate, b: ISODate): string {
  const da = toUTC(a);
  const db = toUTC(b);
  const left = da.getUTCMonth() === db.getUTCMonth() && da.getUTCFullYear() === db.getUTCFullYear()
    ? `${da.getUTCDate()}`
    : da.getUTCFullYear() === db.getUTCFullYear()
      ? `${da.getUTCDate()} ${MONTH_SHORT[da.getUTCMonth()]}`
      : formatDayMonthYear(a);
  return `${left} – ${formatDayMonthYear(b)}`;
}

/** "December 2026" */
export function formatMonth(date: ISODate): string {
  const d = toUTC(date);
  return `${MONTH_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

/** "Wed 2 Dec" or "Wed 2 – Thu 3 Dec" (same month) or "Mon 30 Nov – Wed 2 Dec". */
export function formatSpan(a: ISODate, b: ISODate): string {
  if (a === b) return formatShort(a);
  const [dow] = formatShort(a).split(' ');
  const sameMonth = a.slice(0, 7) === b.slice(0, 7);
  return sameMonth ? `${dow} ${Number(a.slice(8))} – ${formatShort(b)}` : `${formatShort(a)} – ${formatShort(b)}`;
}
