import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CheckCircle2, Circle, CircleDot, AlertTriangle } from 'lucide-react'
import { Avatar, Button, Card, Empty, Info, Modal, Page, Pill, Progress, Select, Tabs, cx, useStore } from '../../ui/kit'
import { addDays, addMonths, daysBetween, fmtDate, quarterEnd, quarterStart, today } from '../../lib/dates'
import { empName, fmtH, healthOf, HEALTH_COLORS, projectStageDays, projectUsed, sumH, templateStages, type Health } from '../../lib/logic'
import type { Project } from '../../lib/types'

const DELAYED = '#dc2626'
function color(p: Project, used: number) {
  const h = healthOf(p, used)
  if (h !== 'Completed' && p.end_date && today() > p.end_date) return DELAYED
  return HEALTH_COLORS[h]
}
function LegendRow() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {(['On Track', 'At Risk', 'Over Budget', 'Completed'] as Health[]).map((h) => <span key={h} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: HEALTH_COLORS[h] }} />{h === 'Over Budget' ? 'Over Budget / Delayed' : h}</span>)}
      <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded bg-ink/60" /> Actual</span>
    </div>
  )
}

function Axis({ from, to, W }: { from: string; to: string; W: number }) {
  const total = daysBetween(from, to) + 1
  const ticks: string[] = []
  for (let d = from; d <= to; d = addDays(d, total > 120 ? 14 : 7)) ticks.push(d)
  const t = today()
  return (
    <div className="relative h-6 border-b border-line text-[10px] text-muted" style={{ width: W }}>
      {ticks.map((d) => <span key={d} className="absolute top-1" style={{ left: (daysBetween(from, d) / total) * W }}>{fmtDate(d)}</span>)}
      {t >= from && t <= to && <span className="absolute -bottom-px h-2 w-0.5 bg-red-500" style={{ left: (daysBetween(from, t) / total) * W }} />}
    </div>
  )
}

export function GanttPortfolio() {
  const store = useStore()
  const nav = useNavigate()
  const [anchor, setAnchor] = useState(quarterStart(today()))
  const [filter, setFilter] = useState('active')
  const from = anchor
  const to = quarterEnd(anchor)
  const total = daysBetween(from, to) + 1
  const W = 640
  const all = store.all('projects').filter((p) => filter === 'all' || p.status === filter || p.id === filter).sort((a, b) => (a.start_date ?? '').localeCompare(b.start_date ?? ''))
  const dated = all.filter((p) => p.start_date && p.end_date)
  const undated = all.filter((p) => !p.start_date || !p.end_date)
  const x = (d: string) => Math.max(0, Math.min(W, (daysBetween(from, d) / total) * W))
  const t = today()

  return (
    <Page title="Portfolio Gantt View" subtitle="Track progress across all projects">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-52">
          <option value="active">All active projects</option><option value="all">All projects</option><option value="archived">Archived</option>
          {store.all('projects').map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
        </Select>
        <div className="flex items-center gap-1 rounded-xl border border-line bg-white px-1">
          <button onClick={() => setAnchor(addMonths(anchor, -3))} className="p-2" aria-label="Previous quarter"><ChevronLeft size={16} /></button>
          <span className="text-sm font-semibold">{fmtDate(from)} – {fmtDate(to, true)}</span>
          <button onClick={() => setAnchor(addMonths(anchor, 3))} className="p-2" aria-label="Next quarter"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="mb-3"><LegendRow /></div>
      <Card pad={false} className="overflow-hidden">
        {dated.length === 0 ? <Empty title="No projects with planned dates in view" /> : (
          <div className="scroll-thin overflow-x-auto">
            <div className="flex" style={{ minWidth: W + 140 }}>
              <div className="sticky left-0 z-10 w-[140px] shrink-0 border-r border-line bg-white">
                <div className="h-6 border-b border-line" />
                {dated.map((p) => (
                  <button key={p.id} onClick={() => nav(`/admin/gantt/${p.id}`)} className="block h-14 w-full border-b border-line px-3 text-left">
                    <div className="truncate text-[13px] font-semibold">{p.name}</div>
                    <div className="text-[11px] text-muted">{p.code}</div>
                  </button>
                ))}
              </div>
              <div className="relative">
                <Axis from={from} to={to} W={W} />
                {t >= from && t <= to && <div className="absolute bottom-0 top-6 w-px bg-red-400/50" style={{ left: x(t) }} />}
                {dated.map((p) => {
                  const used = projectUsed(p.id)
                  const s = p.start_date!, e = p.end_date!
                  const visible = e >= from && s <= to
                  const left = x(s), right = x(addDays(e, 1))
                  const ds = store.all('entries').filter((en) => en.project_id === p.id).map((en) => en.date).sort()
                  const al = ds.length ? x(ds[0]) : 0, ar = ds.length ? x(addDays(ds[ds.length - 1], 1)) : 0
                  const c = color(p, used)
                  return (
                    <button key={p.id} onClick={() => nav(`/admin/gantt/${p.id}`)} className="relative block h-14 border-b border-line" style={{ width: W }} title={`${p.code}: ${fmtDate(s)} – ${fmtDate(e)} · ${fmtH(used)}/${fmtH(p.allocated_hours)}`}>
                      {visible && (
                        <>
                          <div className="absolute top-3 h-5 overflow-hidden rounded-full" style={{ left, width: Math.max(4, right - left), background: c + '33', border: `1.5px solid ${c}` }}>
                            <div className="h-full" style={{ width: `${Math.min(100, (used / p.allocated_hours) * 100)}%`, background: c + 'aa' }} />
                          </div>
                          {ds.length > 0 && <div className="absolute top-[34px] h-1.5 rounded-full bg-ink/60" style={{ left: al, width: Math.max(3, ar - al) }} />}
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Card>
      {undated.length > 0 && (
        <div className="mt-3"><Info tone="amber" icon={<AlertTriangle size={14} className="mt-0.5 shrink-0" />}>
          Not shown (missing planned start/end dates): {undated.map((p) => <button key={p.id} onClick={() => nav(`/admin/projects/${p.id}`)} className="mr-2 font-semibold underline">{p.code}</button>)}
        </Info></div>
      )}
      <p className="mt-3 text-xs text-muted">Bar fill = share of allocated hours used. Dark line = span of actually logged work. Tap a project for the stage-wise view.</p>
    </Page>
  )
}

export function GanttProject() {
  const store = useStore()
  const { id } = useParams()
  const nav = useNavigate()
  const [tab, setTab] = useState<'timeline' | 'details'>('timeline')
  const [stageOpen, setStageOpen] = useState<string | null>(null)
  const p = store.get('projects', id)
  if (!p) return <Page title="Project Gantt" back="/admin/gantt"><Empty title="Project not found" /></Page>
  const used = projectUsed(p.id)
  const health = healthOf(p, used)
  const c = color(p, used)
  const entries = store.all('entries').filter((e) => e.project_id === p.id)
  let cursor = p.start_date
  const stages = templateStages(p).map((s) => {
    const days = projectStageDays(p, s.name)
    const ps = cursor && days != null ? cursor : null
    const pe = ps && days != null ? addDays(ps, Math.max(1, days) - 1) : null
    if (pe) cursor = addDays(pe, 1)
    const se = entries.filter((e) => e.stage === s.name)
    const ds = se.map((e) => e.date).sort()
    const done = se.some((e) => e.stage_completed)
    return { name: s.name, days, ps, pe, as: ds[0] ?? null, ae: ds[ds.length - 1] ?? null, hours: sumH(se), status: done ? 'Completed' : se.length ? 'In Progress' : 'Pending' }
  })
  const dates = [p.start_date, p.end_date, ...stages.flatMap((s) => [s.ps, s.pe, s.as, s.ae])].filter(Boolean) as string[]
  const from = dates.length ? dates.sort()[0] : today()
  const to = dates.length ? dates.sort()[dates.length - 1] : addDays(today(), 30)
  const total = daysBetween(from, to) + 1
  const W = 560
  const x = (d: string) => (daysBetween(from, d) / total) * W
  const open = stageOpen ? entries.filter((e) => e.stage === stageOpen).sort((a, b) => b.date.localeCompare(a.date)) : []

  return (
    <Page title="Project Gantt Detail" back="/admin/gantt">
      <Card className="mb-4">
        <div className="flex items-start justify-between gap-2">
          <div><div className="text-lg font-bold">{p.name}</div><div className="text-xs text-muted">Project ID: {p.code} · {fmtDate(p.start_date, true)} – {fmtDate(p.end_date, true)}</div></div>
          <Pill>{health}</Pill>
        </div>
        <Progress className="mt-3" value={used / p.allocated_hours} color={c} />
        <div className="mt-1 flex justify-between text-xs text-muted"><span>{Math.round((used / p.allocated_hours) * 100)}% of allocation used</span><span>{fmtH(used)} / {fmtH(p.allocated_hours)}</span></div>
        {(!p.start_date || !p.end_date) && <div className="mt-2"><Info tone="amber">Set planned dates in <button className="font-semibold underline" onClick={() => nav(`/admin/projects/${p.id}`)}>project settings</button> to draw the timeline.</Info></div>}
      </Card>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'timeline', label: 'Timeline' }, { value: 'details', label: 'Details' }]} />
      {tab === 'timeline' ? (
        <>
          <div className="mb-3"><LegendRow /></div>
          <Card pad={false} className="overflow-hidden">
            <div className="scroll-thin overflow-x-auto">
              <div className="flex" style={{ minWidth: W + 130 }}>
                <div className="sticky left-0 z-10 w-[130px] shrink-0 border-r border-line bg-white">
                  <div className="h-6 border-b border-line" />
                  {stages.map((s) => <button key={s.name} onClick={() => setStageOpen(s.name)} className="block h-12 w-full truncate border-b border-line px-3 text-left text-[13px] font-semibold">{s.name}</button>)}
                </div>
                <div className="relative">
                  <Axis from={from} to={to} W={W} />
                  {stages.map((s) => {
                    const sc = s.status === 'Completed' ? HEALTH_COLORS.Completed : c
                    return (
                      <button key={s.name} onClick={() => setStageOpen(s.name)} className="relative block h-12 border-b border-line" style={{ width: W }}>
                        {s.ps && s.pe ? (
                          <div className="absolute top-2.5 h-4 rounded-full" style={{ left: x(s.ps), width: Math.max(4, x(addDays(s.pe, 1)) - x(s.ps)), background: sc + '40', border: `1.5px solid ${sc}` }} />
                        ) : (
                          <span className="absolute left-2 top-2.5 text-[11px] italic text-muted">Duration not set</span>
                        )}
                        {s.as && s.ae && <div className="absolute top-8 h-1.5 rounded-full bg-ink/60" style={{ left: x(s.as), width: Math.max(3, x(addDays(s.ae, 1)) - x(s.as)) }} title={`Actual ${fmtDate(s.as)} – ${fmtDate(s.ae)} · ${fmtH(s.hours)}`} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </Card>
          <p className="mt-2 text-xs text-muted">Tap a stage to drill into its logged entries. Derived entirely from stage durations and logged work.</p>
        </>
      ) : (
        <Card>
          {stages.map((s, i) => (
            <button key={s.name} onClick={() => setStageOpen(s.name)} className="flex w-full items-start gap-3 text-left">
              <div className="flex flex-col items-center">
                {s.status === 'Completed' ? <CheckCircle2 size={22} className="text-emerald-500" /> : s.status === 'In Progress' ? <CircleDot size={22} className="text-brand" /> : <Circle size={22} className="text-[#c3c9d8]" />}
                {i < stages.length - 1 && <span className="my-1 h-8 w-px bg-line" />}
              </div>
              <div className="pb-2">
                <div className="text-sm font-semibold">{s.name}</div>
                <div className={cx('text-xs', s.status === 'Completed' ? 'text-emerald-600' : s.status === 'In Progress' ? 'text-brand' : 'text-muted')}>{s.status}{s.hours ? ` · ${fmtH(s.hours)}` : ''}</div>
                <div className="text-[11px] text-muted">Planned: {s.ps ? `${fmtDate(s.ps)} – ${fmtDate(s.pe)}` : 'Duration not set'}{s.as ? ` · Actual: ${fmtDate(s.as)} – ${fmtDate(s.ae)}` : ''}</div>
              </div>
            </button>
          ))}
        </Card>
      )}
      <Modal open={!!stageOpen} onClose={() => setStageOpen(null)} title={`${stageOpen} — logged work`}>
        <div className="mb-2 text-sm text-muted">{open.length} entries · <b className="text-ink">{fmtH(sumH(open))}</b></div>
        {open.length === 0 ? <Empty title="No work logged for this stage yet" /> : open.map((e) => (
          <div key={e.id} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0">
            <Avatar name={empName(e.employee_id)} size={28} />
            <span className="min-w-0 flex-1"><span className="block">{empName(e.employee_id)} <span className="text-xs text-muted">{fmtDate(e.date)}</span></span>{(e.deliverable || e.description) && <span className="block truncate text-xs text-muted">{e.deliverable || e.description}</span>}</span>
            <b>{fmtH(e.hours)}</b>
          </div>
        ))}
        <Button variant="secondary" block className="mt-3" onClick={() => nav(`/admin/hours?project=${p.id}&from=${p.start_date ?? '2000-01-01'}&to=${today()}`)}>Open in Hours</Button>
      </Modal>
    </Page>
  )
}
