import { useNavigate } from 'react-router-dom'
import { Clock, UserX, Plane, Ticket, Users, FolderKanban, CalendarCheck, BarChart3, ChevronRight, Star, FileEdit, Link2, GanttChart } from 'lucide-react'
import { Button, Card, Empty, Progress, Stat, useStore } from '../../ui/kit'
import { DonutCard } from '../../ui/charts'
import { currentUser } from '../../lib/actions'
import { addDays, today, weekStart } from '../../lib/dates'
import { HEALTH_COLORS, bandOf, fmtH, greeting, healthOf, missingDays, projectUsed, sumH, type Health } from '../../lib/logic'

export default function AdminHome() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const t = today()
  const ws = weekStart(t)
  const active = store.all('employees').filter((e) => e.role === 'employee' && e.status === 'active')
  const orgToday = sumH(store.all('entries').filter((e) => e.date === t))
  const missingEmps = active.filter((e) => missingDays(e, addDays(ws, -7)).length > 0)
  const pendingLeave = store.all('leaves').filter((l) => l.status === 'Pending').length
  const openTickets = store.all('tickets').filter((x) => x.status === 'Open' || x.status === 'In Progress').length
  const pendingCorr = store.all('corrections').filter((c) => c.status === 'Pending').length
  const projects = store.all('projects').filter((p) => p.status === 'active')
  const health = new Map<Health, number>()
  for (const p of projects) health.set(healthOf(p), (health.get(healthOf(p)) || 0) + 1)
  const nearing = projects.map((p) => ({ p, used: projectUsed(p.id) })).filter((x) => x.used / x.p.allocated_hours >= 0.85).sort((a, b) => b.used / b.p.allocated_hours - a.used / a.p.allocated_hours)
  const recentAwards = store.all('applause').filter((a) => a.created_at.slice(0, 10) >= ws).length
  const onTrackPct = projects.length ? Math.round(((health.get('On Track') || 0) / projects.length) * 100) : 0

  const quick = [
    { icon: <Users size={18} />, label: 'View Employees', to: '/admin/employees' },
    { icon: <FolderKanban size={18} />, label: 'Manage Projects', to: '/admin/projects' },
    { icon: <Link2 size={18} />, label: 'Assignments', to: '/admin/assignments' },
    { icon: <CalendarCheck size={18} />, label: 'Check Leave Requests', to: '/admin/leave', badge: pendingLeave },
    { icon: <FileEdit size={18} />, label: 'Correction Requests', to: '/admin/corrections', badge: pendingCorr },
    { icon: <BarChart3 size={18} />, label: 'View Analytics', to: '/admin/analytics' },
    { icon: <GanttChart size={18} />, label: 'Gantt Chart', to: '/admin/gantt' },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-24 pt-5 anim-in md:px-6">
      <h1 className="text-[24px] font-bold">{greeting()}, {u.name.split(' ')[0]}!</h1>
      <p className="text-[13px] text-muted">Here's what's happening today</p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={<Clock size={18} />} value={fmtH(orgToday)} label="Org Hours Today" onClick={() => nav('/admin/hours')} />
        <Stat icon={<UserX size={18} />} value={missingEmps.length} label="Missing Entries" tone="violet" onClick={() => nav('/admin/employees?missing=1')} />
        <Stat icon={<Plane size={18} />} value={pendingLeave} label="Pending Leave" tone="sky" onClick={() => nav('/admin/leave')} />
        <Stat icon={<Ticket size={18} />} value={openTickets} label="Open Tickets" tone="amber" onClick={() => nav('/admin/helpdesk')} />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="Quick Actions">
          {quick.map((q) => (
            <button key={q.to} onClick={() => nav(q.to)} className="flex w-full items-center gap-3 border-b border-line py-2.5 text-left text-sm font-medium last:border-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand">{q.icon}</span>
              <span className="flex-1">{q.label}</span>
              {q.badge ? <span className="rounded-full bg-red-500 px-2 text-[11px] font-bold text-white">{q.badge}</span> : null}
              <ChevronRight size={16} className="text-muted" />
            </button>
          ))}
        </Card>
        <div className="space-y-4">
          <Card title="Project Overview" action={<button onClick={() => nav('/admin/projects')} className="text-xs font-semibold text-brand">View All →</button>}>
            <DonutCard unit="%" center={`${onTrackPct}%`} sub="On Track" data={(['On Track', 'At Risk', 'Over Budget'] as Health[]).map((h) => ({ label: h, value: health.get(h) || 0, color: HEALTH_COLORS[h] }))} />
          </Card>
          <Card title="Projects nearing allocation (≥85%)">
            {nearing.length === 0 ? <Empty title="All projects within allocation" /> : nearing.map(({ p, used }) => (
              <button key={p.id} onClick={() => nav(`/admin/analytics/projects?p=${p.id}`)} className="block w-full border-b border-line py-2.5 text-left last:border-0">
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{p.code} <span className="font-normal text-muted">{p.name}</span></span><span className="text-xs font-semibold">{Math.round((used / p.allocated_hours) * 100)}%</span></div>
                <Progress value={used / p.allocated_hours} color={HEALTH_COLORS[healthOf(p, used)]} />
                <div className="mt-1 text-[11px] text-muted">{fmtH(used)} / {fmtH(p.allocated_hours)} · {bandOf(used / p.allocated_hours)}</div>
              </button>
            ))}
          </Card>
        </div>
      </div>

      {missingEmps.length > 0 && (
        <Card className="mt-4" title={`Employees with incomplete logs (${missingEmps.length})`}>
          <p className="mb-2 text-xs text-muted">Weekdays since last Monday with no work and no approved leave. Shown for visibility, not as a target.</p>
          <div className="flex flex-wrap gap-2">
            {missingEmps.map((e) => (
              <button key={e.id} onClick={() => nav(`/admin/calendar/${e.id}`)} className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                {e.name} · {missingDays(e, addDays(ws, -7)).length}d
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3">
        <Star className="text-violet-600" size={22} />
        <div className="flex-1 text-sm"><b>{recentAwards} new achievement{recentAwards === 1 ? '' : 's'} this week</b><div className="text-xs text-muted">Recognize great work with applause</div></div>
        <Button size="sm" variant="outline" onClick={() => nav('/admin/achievements')}>View</Button>
      </div>
    </div>
  )
}
