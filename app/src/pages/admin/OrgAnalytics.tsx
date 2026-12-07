import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Download, Clock, Users, FolderKanban, Briefcase, Coffee, Plane, Percent } from 'lucide-react'
import { Button, Card, Page, Select, Stat, Tabs, useStore } from '../../ui/kit'
import { DonutCard, HBars, LineChart } from '../../ui/charts'
import { RangePicker, presetRange, type Preset } from '../../ui/RangePicker'
import { addDays, fmtDate, fmtMonthShort, range, weekStart, isWeekend } from '../../lib/dates'
import { empName, fmtH, hoursByKey, projectLabel, settings, sumH } from '../../lib/logic'
import { exportCsv, exportPdf, type Col } from '../../lib/export'
import type { WorkEntry } from '../../lib/types'

export default function OrgAnalytics() {
  const store = useStore()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [tab, setTab] = useState<'org' | 'emp'>(sp.get('emp') ? 'emp' : 'org')
  const [emp, setEmp] = useState(sp.get('emp') ?? '')
  const [proj, setProj] = useState('')
  const [loc, setLoc] = useState('')
  const [stage, setStage] = useState('')
  const [preset, setPreset] = useState<Preset>('month')
  const [cf, setCf] = useState('')
  const [ct, setCt] = useState('')
  const [from, to] = presetRange(preset, cf, ct)
  const employees = store.all('employees').filter((e) => e.role === 'employee').sort((a, b) => a.name.localeCompare(b.name))
  const es = store.all('entries').filter((e) => e.date >= from && e.date <= to && (!emp || e.employee_id === emp) && (!proj || e.project_id === proj) && (!loc || e.location === loc) && (!stage || e.stage === stage))
  const total = sumH(es)
  const projectH = sumH(es.filter((e) => e.project_id))
  const internalH = sumH(es.filter((e) => !e.project_id))
  const leaves = store.all('leaves').filter((l) => l.status === 'Approved' && (!emp || l.employee_id === emp))
  const leaveTaken = leaves.reduce((a, l) => a + (l.type === 'Half Day' ? (l.start_date >= from && l.start_date <= to ? 0.5 : 0) : range(l.start_date, l.end_date).filter((d) => d >= from && d <= to && !isWeekend(d)).length), 0)
  const projectsHandled = new Set(es.filter((e) => e.project_id).map((e) => e.project_id)).size
  const people = new Set(es.map((e) => e.employee_id)).size
  const byEmp = hoursByKey(es, (e) => e.employee_id).map((x) => ({ label: empName(x.key), value: x.hours, id: x.key }))
  const byProj = hoursByKey(es, (e) => projectLabel(e, true)).map((x) => ({ label: x.key, value: x.hours }))
  const byStage = hoursByKey(es, (e) => e.stage ?? 'Internal').map((x) => ({ label: x.key, value: x.hours }))
  const byLoc = hoursByKey(es, (e) => e.location).map((x) => ({ label: x.key, value: x.hours }))
  const days = range(from, to)
  const trend = days.length > 70
    ? [...new Set(days.map((d) => d.slice(0, 7)))].map((m) => ({ label: fmtMonthShort(m + '-01'), value: sumH(es.filter((e) => e.date.startsWith(m))) }))
    : [...new Set(days.map((d) => weekStart(d)))].map((w) => ({ label: fmtDate(w), value: sumH(es.filter((e) => e.date >= w && e.date <= addDays(w, 6))) }))
  const stages = [...new Set(store.all('entries').map((e) => e.stage).filter(Boolean))].sort() as string[]

  const cols: Col<WorkEntry>[] = [
    { header: 'Employee', value: (e) => empName(e.employee_id) }, { header: 'Date', value: (e) => e.date }, { header: 'Project', value: (e) => projectLabel(e) },
    { header: 'Stage', value: (e) => e.stage ?? 'Internal' }, { header: 'Hours', value: (e) => e.hours }, { header: 'Location', value: (e) => e.location },
  ]

  return (
    <Page title="Analytics Overview" subtitle="Hours are an effort measure — never a performance score"
      actions={<>
        <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={() => exportCsv(`analytics-${from}_${to}`, cols, es)}>CSV</Button>
        <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={() => exportPdf(`analytics-${from}_${to}`, 'Organization Analytics', `${fmtDate(from, true)} – ${fmtDate(to, true)} · total ${fmtH(total)} · project ${fmtH(projectH)} · internal ${fmtH(internalH)}`, cols, es)}>PDF</Button>
      </>}>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'org', label: 'Organization' }, { value: 'emp', label: 'Employees' }]} />
      <div className="mb-2"><Button size="sm" variant="secondary" icon={<FolderKanban size={14} />} onClick={() => nav('/admin/analytics/projects')}>Project Analytics →</Button></div>
      <Card className="mb-4 space-y-2">
        <RangePicker preset={preset} onPreset={setPreset} from={cf || from} to={ct || to} onFrom={setCf} onTo={setCt} options={['week', 'month', 'last8', '3m', 'quarter', 'custom']} />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Select value={emp} onChange={(e) => setEmp(e.target.value)}><option value="">All employees</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select>
          <Select value={proj} onChange={(e) => setProj(e.target.value)}><option value="">All projects</option>{store.all('projects').map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</Select>
          <Select value={loc} onChange={(e) => setLoc(e.target.value)}><option value="">All locations</option>{settings().locations.map((l) => <option key={l}>{l}</option>)}</Select>
          <Select value={stage} onChange={(e) => setStage(e.target.value)}><option value="">All stages</option>{stages.map((s) => <option key={s}>{s}</option>)}</Select>
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat icon={<Clock size={18} />} value={fmtH(total)} label="Total Hours" />
        <Stat icon={<Briefcase size={18} />} value={fmtH(projectH)} label="Project Hours" tone="sky" />
        <Stat icon={<Coffee size={18} />} value={fmtH(internalH)} label="Internal Hours" tone="amber" />
        <Stat icon={<Plane size={18} />} value={`${leaveTaken}d`} label="Leave Taken" tone="violet" />
        <Stat icon={<FolderKanban size={18} />} value={projectsHandled} label="Projects Handled" tone="green" />
        <Stat icon={<Users size={18} />} value={people} label="Active Employees" />
        <Stat icon={<Percent size={18} />} value={total ? `${Math.round((projectH / total) * 100)}%` : '—'} label="Utilization (project share)" tone="sky" />
        <Stat icon={<Clock size={18} />} value={people && days.filter((d) => !isWeekend(d)).length ? (total / people / Math.max(1, new Set(es.map((e) => e.date)).size)).toFixed(1) : '—'} label="Avg hrs / person-day" tone="violet" />
      </div>
      {tab === 'org' ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card title="Hours trend"><LineChart points={trend} /></Card>
          <Card title="Project breakdown"><DonutCard data={byProj} center={fmtH(total)} /></Card>
          <Card title="Stage distribution"><DonutCard data={byStage} center={`${byStage.length}`} sub="stages" /></Card>
          <Card title="Location distribution"><DonutCard data={byLoc} /></Card>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card title="Employee breakdown (hours logged)">
            <HBars data={byEmp} />
            <p className="mt-3 text-[11px] text-muted">Two people can spend very different time on comparable outcomes — use this for workload visibility, not ranking.</p>
          </Card>
          <Card title="Work distribution by employee">
            {byEmp.map((x) => {
              const mine = es.filter((e) => e.employee_id === x.id)
              const ph = sumH(mine.filter((e) => e.project_id))
              return (
                <button key={x.id} onClick={() => nav(`/admin/employees/${x.id}`)} className="flex w-full items-center justify-between border-b border-line py-2 text-left text-sm last:border-0">
                  <span>{x.label}<span className="block text-xs text-muted">{new Set(mine.filter((e) => e.project_id).map((e) => e.project_id)).size} projects · {Math.round((ph / (x.value || 1)) * 100)}% project time</span></span>
                  <b>{fmtH(x.value)}</b>
                </button>
              )
            })}
          </Card>
        </div>
      )}
    </Page>
  )
}
