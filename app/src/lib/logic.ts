import { store } from './db'
import { addDays, dow, isWeekend, parse, range, today, weekStart } from './dates'
import type { Employee, LeaveRequest, OrgSettings, Project, StageDef, WorkEntry } from './types'

export const DEFAULT_SETTINGS: OrgSettings = {
  id: 'org',
  org_name: 'Digifluence',
  cutoff_day: 6,
  cutoff_time: '16:00',
  locations: ['Office', 'Work From Home', 'College'],
  default_location: 'Office',
  retro_leave_days: 7,
  ticket_flag_days: 5,
  lock_reminder_hours: 24,
  show_weekend: false,
  updated_at: new Date(0).toISOString(),
}

export function settings(): OrgSettings {
  return store.get('settings', 'org') ?? DEFAULT_SETTINGS
}

// ---------- hours ----------
export function fmtH(h: number) {
  return `${+Number(h).toFixed(2)}h`
}
export function fmtHM(h: number) {
  const mins = Math.round(h * 60)
  const H = Math.floor(mins / 60)
  const M = mins % 60
  return M ? `${H}h ${M}m` : `${H}h`
}
export const sumH = (es: WorkEntry[]) => Math.round(es.reduce((a, e) => a + Number(e.hours), 0) * 100) / 100

// ---------- weekly lock ----------
/**
 * The lock moment for a work week (Mon–Sun). The cutoff weekday/time is taken in the week itself
 * when it falls Fri–Sun (e.g. "Sunday 4 PM" locks that week on its own Sunday), or in the following
 * week when the cutoff is set to Mon–Thu (e.g. "Monday 10 AM" locks the previous week).
 */
export function baseLockAt(ws: string, s = settings()): Date {
  const offset = s.cutoff_day < 4 ? s.cutoff_day + 7 : s.cutoff_day
  const d = parse(addDays(ws, offset))
  const [H, M] = s.cutoff_time.split(':').map(Number)
  d.setHours(H, M, 0, 0)
  return d
}
export function lockAt(ws: string): Date {
  let at = baseLockAt(ws)
  for (const x of store.all('cutoff_extensions')) {
    if (x.week_start === ws && new Date(x.until) > at) at = new Date(x.until)
  }
  return at
}
export function isWeekLocked(ws: string, now = new Date()) {
  return now >= lockAt(ws)
}
export function isDateLocked(date: string, now = new Date()) {
  return isWeekLocked(weekStart(date), now)
}

// ---------- projects / stages ----------
export function templateStages(p: Project | undefined): StageDef[] {
  if (!p) return []
  const t = store.get('templates', p.template_id) ?? store.all('templates').find((x) => x.is_default)
  return t ? t.stages : []
}
export function projectStageDays(p: Project, stage: string): number | null {
  if (p.stage_days && p.stage_days[stage] != null) return p.stage_days[stage]
  return templateStages(p).find((s) => s.name === stage)?.days ?? null
}
export function projectUsed(projectId: string) {
  return sumH(store.all('entries').filter((e) => e.project_id === projectId))
}
export type Health = 'On Track' | 'At Risk' | 'Over Budget' | 'Completed'
/** Thresholds (Section 7): <100% On Track (Normal / Approaching), 100–110% At Risk (Reached), ≥110% Over Budget (Significant Overrun). */
export function healthOf(p: Project, used = projectUsed(p.id)): Health {
  if (p.status === 'archived') return 'Completed'
  const pct = p.allocated_hours > 0 ? used / p.allocated_hours : 0
  if (pct >= 1.1) return 'Over Budget'
  if (pct >= 1) return 'At Risk'
  return 'On Track'
}
export function bandOf(pct: number) {
  if (pct >= 1.1) return 'Significant Overrun'
  if (pct >= 1) return 'Allocation Reached'
  if (pct >= 0.85) return 'Approaching Allocation'
  return 'Normal'
}
export const HEALTH_COLORS: Record<Health, string> = {
  'On Track': '#16a34a',
  'At Risk': '#f59e0b',
  'Over Budget': '#dc2626',
  Completed: '#6366f1',
}

export function assignedProjects(empId: string): Project[] {
  const ids = new Set(store.all('assignments').filter((a) => a.employee_id === empId).map((a) => a.project_id))
  return store.all('projects').filter((p) => ids.has(p.id) && p.status === 'active').sort((a, b) => a.code.localeCompare(b.code))
}
export function projectLabel(e: Pick<WorkEntry, 'project_id' | 'category'>, short = false) {
  if (!e.project_id) return e.category ?? 'Other'
  const p = store.get('projects', e.project_id)
  if (!p) return 'Unknown project'
  return short ? p.name : `${p.code} — ${p.name}`
}
export function empName(id: string | null | undefined) {
  return store.get('employees', id)?.name ?? 'Unknown'
}

// ---------- leave ----------
export function leaveDates(l: LeaveRequest) {
  return range(l.start_date, l.end_date)
}
export function leaveDays(l: LeaveRequest) {
  if (l.type === 'Half Day') return 0.5
  return leaveDates(l).filter((d) => !isWeekend(d)).length
}
export function approvedLeaveOn(empId: string, date: string) {
  return store.all('leaves').find((l) => l.employee_id === empId && l.status === 'Approved' && l.start_date <= date && l.end_date >= date)
}

// ---------- entries / calendar ----------
export function entriesOf(empId: string, from?: string, to?: string) {
  return store.all('entries').filter((e) => e.employee_id === empId && (!from || e.date >= from) && (!to || e.date <= to))
}
export function entriesOn(empId: string, date: string) {
  return store.all('entries').filter((e) => e.employee_id === empId && e.date === date)
}

export type DayStatus = 'logged' | 'missing' | 'leave' | 'future' | 'neutral'
export function dayStatus(emp: Employee, date: string, t = today()): DayStatus {
  if (date < emp.join_date) return 'neutral'
  if (approvedLeaveOn(emp.id, date)) return 'leave'
  const es = entriesOn(emp.id, date)
  if (es.length) return 'logged'
  if (date > t) return 'future'
  if (date === t || isWeekend(date)) return 'neutral'
  return 'missing'
}
/** Weekdays with no work and no approved leave, between from and yesterday. */
export function missingDays(emp: Employee, from: string, to = addDays(today(), -1)) {
  const start = from < emp.join_date ? emp.join_date : from
  if (emp.status !== 'active') return []
  return range(start, to).filter((d) => dayStatus(emp, d) === 'missing')
}

export function hoursByKey<T extends string>(es: WorkEntry[], key: (e: WorkEntry) => T) {
  const m = new Map<T, number>()
  for (const e of es) m.set(key(e), (m.get(key(e)) || 0) + Number(e.hours))
  return Array.from(m.entries()).map(([k, v]) => ({ key: k, hours: Math.round(v * 100) / 100 })).sort((a, b) => b.hours - a.hours)
}

export function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'
}

export function nextCode(prefix: string, codes: string[], width: number, start: number) {
  let max = start
  for (const c of codes) {
    const n = parseInt(c.replace(/\D/g, ''), 10)
    if (!isNaN(n) && n > max) max = n
  }
  return `${prefix}${String(max + 1).padStart(width, '0')}`
}

export function uid() {
  return crypto.randomUUID()
}
export const nowIso = () => new Date().toISOString()
export { dow }
