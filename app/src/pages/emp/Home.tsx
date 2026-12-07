import { useNavigate } from 'react-router-dom'
import { Clock, FolderOpen, CheckCircle2, Trophy, Plus, CalendarDays, CalendarRange, BarChart3, ChevronRight, ListChecks, Hourglass, Plane, AlertCircle } from 'lucide-react'
import { Button, Card, Info, Stat, useStore } from '../../ui/kit'
import { currentUser } from '../../lib/actions'
import { addDays, DOW_LONG, dow, fmtDate, today, weekStart } from '../../lib/dates'
import { assignedProjects, entriesOf, entriesOn, fmtH, greeting, isWeekLocked, missingDays, sumH } from '../../lib/logic'

export default function EmpHome() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const t = today()
  const todays = entriesOn(u.id, t)
  const projects = new Set(todays.filter((e) => e.project_id).map((e) => e.project_id)).size
  const stagesDone = todays.filter((e) => e.stage_completed).length
  const applause = store.all('applause').filter((a) => a.employee_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const assigned = assignedProjects(u.id)
  const ws = weekStart(t)
  const weekEntries = entriesOf(u.id, ws, t)
  const daysWithWork = new Set(weekEntries.map((e) => e.date)).size
  const avg = daysWithWork ? sumH(weekEntries) / daysWithWork : 0
  const from = isWeekLocked(addDays(ws, -7)) ? ws : addDays(ws, -7)
  const missing = missingDays(u, from)
  const first = u.name.split(' ')[0]

  const links = [
    { label: "Today's Work", icon: <ListChecks size={18} />, to: `/day/${t}` },
    { label: 'This Week', icon: <CalendarRange size={18} />, to: '/week' },
    { label: 'My Projects', icon: <FolderOpen size={18} />, to: '/projects' },
    { label: 'Calendar', icon: <CalendarDays size={18} />, to: '/calendar' },
    { label: 'Analytics', icon: <BarChart3 size={18} />, to: '/analytics' },
    { label: 'Achievements', icon: <Trophy size={18} />, to: '/achievements' },
    { label: 'Apply for Leave', icon: <Plane size={18} />, to: '/leave/apply' },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 anim-in md:px-6">
      <h1 className="text-[24px] font-bold text-ink">{greeting().replace('Good ', 'Good ')}, {first}! <span className="inline-block">👋</span></h1>
      <p className="text-[13px] text-muted">Here's your today's snapshot</p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={<Clock size={18} />} value={fmtH(sumH(todays))} label="Hours Logged" onClick={() => nav(`/day/${t}`)} />
        <Stat icon={<FolderOpen size={18} />} value={projects} label="Projects Touched" tone="sky" onClick={() => nav('/projects')} />
        <Stat icon={<CheckCircle2 size={18} />} value={stagesDone} label="Stages Completed" tone="green" />
        <Stat icon={<Trophy size={18} />} value={applause.length} label="Achievements" tone="amber" onClick={() => nav('/achievements')} />
      </div>

      {assigned.length === 0 ? (
        <Card className="mt-4 border-amber-200 bg-amber-50/60">
          <div className="flex items-start gap-3">
            <Hourglass className="mt-0.5 text-amber-600" size={22} />
            <div className="flex-1">
              <div className="font-semibold text-ink">Allocations Pending</div>
              <p className="text-sm text-muted">You haven't been assigned to a project yet. You can still log internal time (meetings, training). If this seems wrong, raise a Helpdesk ticket.</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => nav('/add')} icon={<Plus size={14} />}>Log internal time</Button>
                <Button size="sm" variant="outline" onClick={() => nav('/helpdesk/new')}>Contact Helpdesk</Button>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Button size="lg" block className="mt-4" icon={<Plus size={20} />} onClick={() => nav('/add')}>Add Work</Button>
      )}

      <p className="mt-3 text-center text-xs text-muted">
        {fmtH(sumH(todays))} logged today{avg > 0 && <> · Your average this week: <b className="text-ink">{avg.toFixed(1)} hrs/day</b></>}
      </p>

      {missing.length > 0 && (
        <div className="mt-4">
          <Info tone="amber" icon={<AlertCircle size={16} className="mt-0.5 shrink-0" />}>
            You haven't logged any work for <b>{missing.slice(-2).map((d) => `${DOW_LONG[dow(d)]} (${fmtDate(d)})`).join(' and ')}</b>
            {missing.length > 2 && ` and ${missing.length - 2} more day(s)`}.{' '}
            <button className="font-semibold underline" onClick={() => nav(`/add?date=${missing[missing.length - 1]}`)}>Add now</button>
          </Info>
        </div>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="Quick Access" pad>
          <div className="-my-1">
            {links.map((l) => (
              <button key={l.label} onClick={() => nav(l.to)} className="flex w-full items-center gap-3 border-b border-line py-3 text-left text-sm font-medium last:border-0">
                <span className="text-brand">{l.icon}</span>
                <span className="flex-1">{l.label}</span>
                <ChevronRight size={16} className="text-muted" />
              </button>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          {applause[0] ? (
            <Card className="bg-gradient-to-br from-amber-50 to-white">
              <div className="flex items-center gap-3">
                <span className="text-4xl">🏆</span>
                <div className="min-w-0">
                  <div className="font-bold text-ink">{applause[0].badge ? applause[0].badge : 'Great work!'}</div>
                  <div className="truncate text-sm text-muted">“{applause[0].message}” — {applause[0].from_name}</div>
                  <button onClick={() => nav('/achievements')} className="mt-1 text-xs font-semibold text-brand">View achievements →</button>
                </div>
              </div>
            </Card>
          ) : (
            <Card><p className="text-sm text-muted">Your recognitions will show up here.</p></Card>
          )}
          <Card title="Today's entries" action={<button className="text-xs font-semibold text-brand" onClick={() => nav(`/day/${t}`)}>View all</button>}>
            {todays.length === 0 ? <p className="text-sm text-muted">No work logged yet today.</p> : todays.slice(0, 4).map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0">
                <span className="min-w-0 truncate">{e.project_id ? store.get('projects', e.project_id)?.name : e.category}{e.stage && <span className="text-muted"> · {e.stage}</span>}</span>
                <b className="shrink-0">{fmtH(e.hours)}</b>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  )
}
