import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Download, Clock, Users, Target, TrendingUp, GanttChart } from 'lucide-react'
import { Button, Card, Empty, Input, Page, Pill, Progress, Select, Stat, useStore } from '../../ui/kit'
import { DonutCard, HBars, VBars } from '../../ui/charts'
import { addDays, daysBetween, fmtDate, today, weekStart } from '../../lib/dates'
import { bandOf, empName, fmtH, healthOf, HEALTH_COLORS, hoursByKey, projectStageDays, sumH, templateStages } from '../../lib/logic'
import { exportCsv, exportPdf } from '../../lib/export'

export default function ProjectAnalytics() {
  const store = useStore()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const projects = [...store.all('projects')].sort((a, b) => (a.status === b.status ? a.code.localeCompare(b.code) : a.status === 'active' ? -1 : 1))
  const pid = sp.get('p') ?? projects[0]?.id ?? ''
  const p = store.get('projects', pid)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  if (!p) return <Page title="Project Analytics"><Empty title="No projects yet" /></Page>

  const lifetime = store.all('entries').filter((e) => e.project_id === p.id)
  const es = lifetime.filter((e) => (!from || e.date >= from) && (!to || e.date <= to))
  const usedAll = sumH(lifetime)
  const used = sumH(es)
  const health = healthOf(p, usedAll)
  const pct = usedAll / p.allocated_hours
  const byEmp = hoursByKey(es, (e) => e.employee_id).map((x) => ({ label: empName(x.key), value: x.hours }))
  const byStage = hoursByKey(es, (e) => e.stage ?? 'Other').map((x) => ({ label: x.key, value: x.hours }))
  const weeks: string[] = []
  const lastWs = weekStart(to || today())
  for (let i = 9; i >= 0; i--) weeks.push(addDays(lastWs, -7 * i))
  const byWeek = weeks.map((w) => ({ label: fmtDate(w), value: sumH(es.filter((e) => e.date >= w && e.date <= addDays(w, 6))) }))

  // planned vs actual schedule
  const elapsed = p.start_date && p.end_date ? Math.min(1, Math.max(0, daysBetween(p.start_date, today()) / Math.max(1, daysBetween(p.start_date, p.end_date)))) : null
  const stages = templateStages(p).map((s) => {
    const se = lifetime.filter((e) => e.stage === s.name).map((e) => e.date).sort()
    return { name: s.name, planned: projectStageDays(p, s.name), actual: se.length ? daysBetween(se[0], se[se.length - 1]) + 1 : 0, hours: sumH(lifetime.filter((e) => e.stage === s.name)) }
  })

  const rows = byEmp.map((x) => ({ employee: x.label, hours: x.value }))
  const cols = [{ header: 'Employee', value: (r: (typeof rows)[number]) => r.employee }, { header: 'Hours', value: (r: (typeof rows)[number]) => r.hours }]

  return (
    <Page title="Project Analytics" back="/admin/analytics"
      actions={<>
        <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={() => exportCsv(`${p.code}-analytics`, [{ header: 'Date', value: (e: (typeof es)[number]) => e.date }, { header: 'Employee', value: (e) => empName(e.employee_id) }, { header: 'Stage', value: (e) => e.stage ?? '' }, { header: 'Hours', value: (e) => e.hours }, { header: 'Deliverable', value: (e) => e.deliverable }], es)}>CSV</Button>
        <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={() => exportPdf(`${p.code}-analytics`, `${p.code} — ${p.name}`, `Allocated ${p.allocated_hours}h · Used ${usedAll}h · ${health}`, cols, rows, (doc, y) => { doc.setFontSize(10); doc.setTextColor(30, 30, 30); byStage.forEach((s, i) => doc.text(`${s.label}: ${s.value}h`, 40 + (i % 3) * 170, y + Math.floor(i / 3) * 14)); return y + Math.ceil(byStage.length / 3) * 14 + 10 })}>PDF</Button>
      </>}>
      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={pid} onChange={(e) => setSp({ p: e.target.value })} className="max-w-xs">
          {projects.map((x) => <option key={x.id} value={x.id}>{x.code} — {x.name}{x.status === 'archived' ? ' (archived)' : ''}</option>)}
        </Select>
        <Input type="date" className="w-[150px]" value={from} onChange={(e) => setFrom(e.target.value)} title="From (blank = project lifetime)" />
        <Input type="date" className="w-[150px]" value={to} onChange={(e) => setTo(e.target.value)} title="To" />
        {(from || to) && <Button size="sm" variant="ghost" onClick={() => { setFrom(''); setTo('') }}>Lifetime</Button>}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={<Target size={18} />} value={fmtH(p.allocated_hours)} label="Allocated" />
        <Stat icon={<Clock size={18} />} value={fmtH(used)} label={from || to ? 'Used (range)' : 'Used'} tone="sky" />
        <Stat icon={<TrendingUp size={18} />} value={usedAll > p.allocated_hours ? `-${fmtH(+(usedAll - p.allocated_hours).toFixed(2))}` : fmtH(+(p.allocated_hours - usedAll).toFixed(2))} label={usedAll > p.allocated_hours ? 'Overrun' : 'Remaining'} tone={usedAll > p.allocated_hours ? 'red' : 'green'} />
        <Stat icon={<Users size={18} />} value={byEmp.length} label="People involved" tone="violet" />
      </div>
      <Card className="mt-4">
        <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold">Allocation used</span><Pill>{health}</Pill></div>
        <Progress value={pct} color={HEALTH_COLORS[health]} />
        <div className="mt-1 flex justify-between text-xs text-muted"><span>{Math.round(pct * 100)}% · {bandOf(pct)}</span><span>{fmtH(usedAll)} / {fmtH(p.allocated_hours)}</span></div>
        {elapsed != null && (
          <>
            <div className="mb-1 mt-3 text-sm font-semibold">Schedule elapsed (planned {fmtDate(p.start_date, true)} – {fmtDate(p.end_date, true)})</div>
            <Progress value={elapsed} color="#94a3b8" />
            <div className="mt-1 text-xs text-muted">{Math.round(elapsed * 100)}% of planned time elapsed vs {Math.round(pct * 100)}% of hours used</div>
          </>
        )}
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="Hours by stage"><DonutCard data={byStage.map((s) => ({ label: s.label, value: s.value }))} center={fmtH(used)} unit="h" /></Card>
        <Card title="Hours by employee"><HBars data={byEmp} /></Card>
        <Card title="Hours by week"><VBars data={byWeek} /></Card>
        <Card title="Planned vs actual by stage" action={<Button size="sm" variant="ghost" icon={<GanttChart size={14} />} onClick={() => nav(`/admin/gantt/${p.id}`)}>Gantt</Button>}>
          <table className="w-full text-xs">
            <thead className="text-muted"><tr><th className="py-1 text-left">Stage</th><th className="text-right">Planned d</th><th className="text-right">Actual d</th><th className="text-right">Hours</th></tr></thead>
            <tbody>{stages.map((s) => <tr key={s.name} className="border-t border-line"><td className="py-1.5">{s.name}</td><td className="text-right">{s.planned ?? '—'}</td><td className={`text-right ${s.planned != null && s.actual > s.planned ? 'font-bold text-red-600' : ''}`}>{s.actual || '—'}</td><td className="text-right">{s.hours ? fmtH(s.hours) : '—'}</td></tr>)}</tbody>
          </table>
        </Card>
      </div>
    </Page>
  )
}
