// Minimal, useful reminders (Section 26) computed from live data rather than stored.
import { store } from './db'
import { addDays, DOW_LONG, dow, today, weekStart } from './dates'
import { assignedProjects, isWeekLocked, lockAt, missingDays, projectUsed, settings } from './logic'
import type { Employee } from './types'

export interface Reminder { id: string; title: string; body: string; link: string; tone: 'amber' | 'blue' | 'red' }

export function computedReminders(user: Employee): Reminder[] {
  const out: Reminder[] = []
  const t = today()
  const ws = weekStart(t)
  if (user.role === 'employee') {
    // Lock reminder
    const lw = [addDays(ws, -7), ws].find((w) => !isWeekLocked(w))
    if (lw) {
      const at = lockAt(lw)
      const hrs = (at.getTime() - Date.now()) / 3600000
      if (hrs > 0 && hrs <= settings().lock_reminder_hours) {
        out.push({ id: 'lock', tone: 'amber', title: 'Weekly lock is coming up', body: `Entries for the week of ${lw.slice(5)} lock ${at.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. Review your week.`, link: `/week?w=${lw}` })
      }
    }
    // Missing entries in the open (unlocked) part of the last two weeks
    const from = isWeekLocked(addDays(ws, -7)) ? ws : addDays(ws, -7)
    const miss = missingDays(user, from)
    if (miss.length) {
      const names = miss.slice(-3).map((d) => DOW_LONG[dow(d)])
      out.push({ id: 'missing', tone: 'blue', title: 'Missing entries', body: `You haven't logged any work for ${names.join(', ')}${miss.length > 3 ? ` and ${miss.length - 3} more day(s)` : ''}.`, link: `/day/${miss[miss.length - 1]}` })
    }
    for (const p of assignedProjects(user.id)) {
      const pct = projectUsed(p.id) / p.allocated_hours
      if (pct >= 0.85) out.push({ id: `alloc-${p.id}`, tone: pct >= 1 ? 'red' : 'amber', title: `${p.code} ${pct >= 1 ? 'allocation reached' : 'approaching allocation'}`, body: `${p.name} has used ${Math.round(pct * 100)}% of its project allocation.`, link: '/add' })
    }
  } else {
    const ps = store.all('projects').filter((p) => p.status === 'active')
    for (const p of ps) {
      const pct = projectUsed(p.id) / p.allocated_hours
      if (pct >= 0.85) out.push({ id: `alloc-${p.id}`, tone: pct >= 1.1 ? 'red' : 'amber', title: `${p.code} at ${Math.round(pct * 100)}% of allocation`, body: p.name, link: `/admin/analytics/projects?p=${p.id}` })
    }
    const flag = settings().ticket_flag_days
    const old = store.all('tickets').filter((tk) => (tk.status === 'Open' || tk.status === 'In Progress') && Date.now() - new Date(tk.created_at).getTime() > flag * 86400000)
    if (old.length) out.push({ id: 'tickets', tone: 'red', title: `${old.length} ticket(s) open > ${flag} days`, body: old.map((x) => x.code).join(', '), link: '/admin/helpdesk' })
  }
  return out
}
