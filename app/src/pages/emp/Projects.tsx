import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronRight, Clock, FolderKanban, Users, Flag, PlayCircle, CheckCircle2, Package, Lock } from 'lucide-react'
import { Avatar, Button, Card, Empty, Info, Modal, Page, Pill, Progress, Segmented, Stat, Tabs, useStore } from '../../ui/kit'
import { HBars, VBars } from '../../ui/charts'
import { StageList, StageTimeline, StageIcon, computeStages, ganttColor } from '../../ui/StageGantt'
import { currentUser } from '../../lib/actions'
import { addDays, fmtDate, today, weekStart } from '../../lib/dates'
import { assignedProjects, fmtH, healthOf, projectUsed, sumH } from '../../lib/logic'
import type { Project, WorkEntry } from '../../lib/types'

/** Projects the employee is assigned to, plus any they have logged on (incl. archived/unassigned since). */
function myProjects(empId: string, store: ReturnType<typeof useStore>) {
  const assigned = new Set(assignedProjects(empId).map((p) => p.id))
  const logged = new Set(store.all('entries').filter((e) => e.employee_id === empId && e.project_id).map((e) => e.project_id!))
  const ids = new Set([...assigned, ...logged])
  return { assigned, list: store.all('projects').filter((p) => ids.has(p.id)).sort((a, b) => (a.status === b.status ? a.code.localeCompare(b.code) : a.status === 'active' ? -1 : 1)) }
}

export function MyProjects() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [filter, setFilter] = useState<'active' | 'all'>('active')
  const { assigned, list } = myProjects(u.id, store)
  const rows = list.filter((p) => filter === 'all' || (p.status === 'active' && assigned.has(p.id)))
  return (
    <Page title="My Projects" subtitle="Gantt chart, hours, team and timeline for your projects">
      <Segmented className="mb-3" size="sm" value={filter} onChange={setFilter} options={[{ value: 'active', label: 'Assigned' }, { value: 'all', label: 'All incl. past' }]} />
      {rows.length === 0 ? (
        <Card><Empty icon={<FolderKanban size={24} />} title="No projects yet" text="Projects appear here once your admin assigns you." /></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((p) => {
            const used = projectUsed(p.id)
            const h = healthOf(p, used)
            const mine = sumH(store.all('entries').filter((e) => e.project_id === p.id && e.employee_id === u.id))
            const team = store.all('assignments').filter((a) => a.project_id === p.id).length
            const stages = computeStages(p, store.all('entries').filter((e) => e.project_id === p.id))
            const cur = stages.find((s) => s.status === 'In Progress') ?? stages.find((s) => s.status === 'Pending')
            return (
              <button key={p.id} onClick={() => nav(`/projects/${p.id}`)} className="rounded-2xl border border-line bg-white p-4 text-left shadow-[0_1px_2px_rgba(16,24,64,.04)]">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-brand">{p.code}</div>
                    <div className="truncate font-semibold">{p.name}</div>
                  </div>
                  <Pill>{h}</Pill>
                  <ChevronRight size={16} className="mt-1 text-muted" />
                </div>
                <Progress className="mt-3" value={p.allocated_hours ? used / p.allocated_hours : 0} color={ganttColor(p, used)} />
                <div className="mt-1 flex justify-between text-[11px] text-muted"><span>{fmtH(used)} / {fmtH(p.allocated_hours)} used</span><span>{p.allocated_hours ? Math.round((used / p.allocated_hours) * 100) : 0}%</span></div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <span><span className="block text-muted">My hours</span><b>{fmtH(mine)}</b></span>
                  <span><span className="block text-muted">Team</span><b>{team}</b></span>
                  <span><span className="block text-muted">Stage</span><b className="block truncate">{p.status === 'archived' ? 'Done' : cur?.name ?? '—'}</b></span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </Page>
  )
}

type Tab = 'gantt' | 'hours' | 'team' | 'timeline'

export function MyProjectDetail() {
  const store = useStore()
  const u = currentUser()!
  const { id } = useParams()
  const nav = useNavigate()
  const [tab, setTab] = useState<Tab>('gantt')
  const [stageOpen, setStageOpen] = useState<string | null>(null)
  const { list } = myProjects(u.id, store)
  const p = list.find((x) => x.id === id)
  if (!p) return <Page title="Project" back="/projects"><Empty title="Project not available" text="You can only view projects you are assigned to or have logged work on." /></Page>
  const all = store.all('entries').filter((e) => e.project_id === p.id)
  const mine = all.filter((e) => e.employee_id === u.id)
  const used = sumH(all)
  const health = healthOf(p, used)
  const stages = computeStages(p, all)
  const open = stageOpen ? mine.filter((e) => e.stage === stageOpen).sort((a, b) => b.date.localeCompare(a.date)) : []
  const openAll = stageOpen ? all.filter((e) => e.stage === stageOpen) : []

  return (
    <Page title={p.name} subtitle={`${p.code}${p.project_type ? ` · ${p.project_type}` : ''}`} back="/projects">
      <Card className="mb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs text-muted">Planned: {p.start_date ? fmtDate(p.start_date, true) : '—'} – {p.end_date ? fmtDate(p.end_date, true) : '—'}</div>
          <Pill>{health}</Pill>
        </div>
        <Progress className="mt-3" value={p.allocated_hours ? used / p.allocated_hours : 0} color={ganttColor(p, used)} />
        <div className="mt-1 flex justify-between text-xs text-muted"><span>{p.allocated_hours ? Math.round((used / p.allocated_hours) * 100) : 0}% of allocation used</span><span>{fmtH(used)} / {fmtH(p.allocated_hours)}</span></div>
        {p.description && <p className="mt-2 text-sm text-ink/80">{p.description}</p>}
        {p.status === 'archived' && <div className="mt-2"><Info tone="green">This project is completed and archived.</Info></div>}
      </Card>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'gantt', label: 'Gantt' }, { value: 'hours', label: 'Hours' }, { value: 'team', label: 'Team' }, { value: 'timeline', label: 'Timeline' }]} />

      {tab === 'gantt' && (
        <>
          {(!p.start_date || !p.end_date) && <div className="mb-3"><Info tone="amber">Planned dates aren't set yet, so stage bars may be missing. Actual work is still shown.</Info></div>}
          <StageTimeline project={p} stages={stages} onStage={setStageOpen} />
          <p className="mt-2 text-xs text-muted">Outlined bar = planned stage window · dark line = when work was actually logged · red tick = today. Tap a stage to see your entries.</p>
        </>
      )}

      {tab === 'hours' && <HoursTab p={p} used={used} all={all} mine={mine} />}
      {tab === 'team' && <TeamTab p={p} />}
      {tab === 'timeline' && <TimelineTab p={p} stages={stages} mine={mine} onStage={setStageOpen} />}

      <Modal open={!!stageOpen} onClose={() => setStageOpen(null)} title={`${stageOpen} — my work`}>
        <div className="mb-2 text-sm text-muted">Team total on this stage: <b className="text-ink">{fmtH(sumH(openAll))}</b> · Mine: <b className="text-ink">{fmtH(sumH(open))}</b></div>
        {open.length === 0 ? <Empty title="You haven't logged work on this stage" /> : open.map((e) => (
          <button key={e.id} onClick={() => nav(`/day/${e.date}`)} className="flex w-full items-center gap-3 border-b border-line py-2 text-left text-sm last:border-0">
            <span className="w-14 shrink-0 text-xs text-muted">{fmtDate(e.date)}</span>
            <span className="min-w-0 flex-1 truncate">{e.deliverable || e.description || '—'}{e.stage_completed && <span className="ml-1 text-xs font-semibold text-emerald-600">· stage completed</span>}</span>
            <b>{fmtH(e.hours)}</b>
          </button>
        ))}
        {p.status === 'active' && <Button block className="mt-3" onClick={() => nav(`/add?project=${p.id}`)}>Log work on this project</Button>}
      </Modal>
    </Page>
  )
}

function HoursTab({ p, used, all, mine }: { p: Project; used: number; all: WorkEntry[]; mine: WorkEntry[] }) {
  const nav = useNavigate()
  const myH = sumH(mine)
  const remaining = +(p.allocated_hours - used).toFixed(2)
  const t = today()
  const ws = weekStart(t)
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(ws, -7 * (7 - i)))
  const stageNames = [...new Set(all.map((e) => e.stage).filter(Boolean))] as string[]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={<Clock size={18} />} value={fmtH(p.allocated_hours)} label="Allocated" />
        <Stat icon={<Clock size={18} />} value={fmtH(used)} label="Used (team)" tone="sky" />
        <Stat icon={<Clock size={18} />} value={remaining < 0 ? `-${fmtH(-remaining)}` : fmtH(remaining)} label={remaining < 0 ? 'Over allocation' : 'Remaining'} tone={remaining < 0 ? 'red' : 'green'} />
        <Stat icon={<Clock size={18} />} value={fmtH(myH)} label={`My hours · ${used ? Math.round((myH / used) * 100) : 0}% share`} tone="violet" />
      </div>
      <Card title="My hours by week (last 8 weeks)">
        <VBars data={weeks.map((w) => ({ label: fmtDate(w), value: sumH(mine.filter((e) => e.date >= w && e.date <= addDays(w, 6))) }))} />
      </Card>
      <Card title="Hours by stage">
        <HBars data={stageNames.map((s) => {
          const me = sumH(mine.filter((e) => e.stage === s))
          return { label: s, value: sumH(all.filter((e) => e.stage === s)), sub: `mine ${fmtH(me)}` }
        }).sort((a, b) => b.value - a.value)} />
      </Card>
      <Card title="My recent entries" action={p.status === 'active' ? <button className="text-xs font-semibold text-brand" onClick={() => nav(`/add?project=${p.id}`)}>+ Log work</button> : undefined}>
        {mine.length === 0 ? <Empty title="No hours logged by you yet" /> : [...mine].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((e) => (
          <div key={e.id} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0">
            <span className="w-14 shrink-0 text-xs text-muted">{fmtDate(e.date)}</span>
            <span className="min-w-0 flex-1 truncate">{e.stage}{e.description && <span className="text-muted"> · {e.description}</span>}</span>
            <b>{fmtH(e.hours)}</b>
          </div>
        ))}
      </Card>
    </div>
  )
}

function TeamTab({ p }: { p: Project }) {
  const store = useStore()
  const u = currentUser()!
  const team = store.all('assignments').filter((a) => a.project_id === p.id).map((a) => store.get('employees', a.employee_id)).filter((e) => e && e.status === 'active').sort((a, b) => (a!.id === u.id ? -1 : b!.id === u.id ? 1 : a!.name.localeCompare(b!.name)))
  const loggers = new Set(store.all('entries').filter((e) => e.project_id === p.id).map((e) => e.employee_id))
  return (
    <div className="space-y-3">
      <Card title={<span className="flex items-center gap-2"><Users size={16} /> Team ({team.length})</span>}>
        {team.length === 0 ? <Empty title="No one is assigned yet" /> : team.map((e) => (
          <div key={e!.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
            <Avatar name={e!.name} size={36} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{e!.name}{e!.id === u.id && <span className="ml-1 text-xs font-normal text-muted">(you)</span>}</div>
              <div className="text-xs text-muted">{e!.code} · {e!.default_location}</div>
            </div>
            {loggers.has(e!.id) ? <Pill tone="Approved">Contributing</Pill> : <Pill tone="Low">Not started</Pill>}
          </div>
        ))}
      </Card>
      <Info icon={<Lock size={14} className="mt-0.5 shrink-0" />}>Individual hours of teammates are private — only project totals are shared.</Info>
    </div>
  )
}

function TimelineTab({ p, stages, mine, onStage }: { p: Project; stages: ReturnType<typeof computeStages>; mine: WorkEntry[]; onStage: (s: string) => void }) {
  const t = today()
  type Ev = { date: string; icon: ReactNode; title: string; sub?: string }
  const events: Ev[] = []
  if (p.start_date) events.push({ date: p.start_date, icon: <PlayCircle size={18} className="text-brand" />, title: 'Project start (planned)' })
  for (const s of stages) {
    if (s.as) events.push({ date: s.as, icon: <StageIcon status="In Progress" size={18} />, title: `${s.name} started`, sub: 'First work logged' })
    if (s.completedOn) events.push({ date: s.completedOn, icon: <CheckCircle2 size={18} className="text-emerald-500" />, title: `${s.name} completed` })
  }
  for (const e of mine.filter((e) => e.deliverable)) events.push({ date: e.date, icon: <Package size={18} className="text-violet-600" />, title: e.deliverable, sub: `My deliverable · ${e.stage ?? ''}` })
  if (p.end_date) events.push({ date: p.end_date, icon: <Flag size={18} className={p.end_date < t && p.status === 'active' ? 'text-red-500' : 'text-ink'} />, title: 'Planned end', sub: p.end_date < t && p.status === 'active' ? 'Past due' : undefined })
  events.sort((a, b) => a.date.localeCompare(b.date))
  const [view, setView] = useState<'stages' | 'events'>('stages')
  return (
    <>
      <Segmented className="mb-3" size="sm" value={view} onChange={setView} options={[{ value: 'stages', label: 'Stage milestones' }, { value: 'events', label: 'Activity' }]} />
      {view === 'stages' ? <StageList stages={stages} onStage={onStage} extra={(s) => s.completedOn ? <div className="text-[11px] text-emerald-600">Completed on {fmtDate(s.completedOn, true)}</div> : null} /> : (
        <Card>
          {events.length === 0 ? <Empty title="Nothing on the timeline yet" /> : events.map((ev, i) => {
            const todayLine = ev.date > t && (i === 0 || events[i - 1].date <= t)
            return (
              <div key={i}>
                {todayLine && <div className="my-1 flex items-center gap-2 text-[11px] font-semibold text-red-500"><span className="h-px flex-1 bg-red-300" />Today<span className="h-px flex-1 bg-red-300" /></div>}
                <div className="flex gap-3">
                  <div className="flex flex-col items-center">{ev.icon}{i < events.length - 1 && <span className="my-1 w-px flex-1 bg-line" />}</div>
                  <div className="pb-3">
                    <div className="text-xs text-muted">{fmtDate(ev.date, true)}</div>
                    <div className="text-sm font-semibold">{ev.title}</div>
                    {ev.sub && <div className="text-xs text-muted">{ev.sub}</div>}
                  </div>
                </div>
              </div>
            )
          })}
        </Card>
      )}
    </>
  )
}
