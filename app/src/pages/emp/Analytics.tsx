import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, FolderOpen, BarChart3, Lightbulb, Download, Star, Layers } from 'lucide-react'
import { Button, Card, Page, Stat, useStore } from '../../ui/kit'
import { DonutCard, LineChart } from '../../ui/charts'
import { RangePicker, presetRange, type Preset } from '../../ui/RangePicker'
import { currentUser } from '../../lib/actions'
import { addDays, fmtDate, range, weekStart } from '../../lib/dates'
import { entriesOf, fmtH, hoursByKey, projectLabel, sumH } from '../../lib/logic'

export default function EmpAnalytics() {
  useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [preset, setPreset] = useState<Preset>('month')
  const [cf, setCf] = useState('')
  const [ct, setCt] = useState('')
  const [from, to] = presetRange(preset, cf, ct)
  const es = entriesOf(u.id, from, to)
  const total = sumH(es)
  const days = new Set(es.map((e) => e.date)).size
  const byProject = hoursByKey(es, (e) => projectLabel(e, true))
  const byStage = hoursByKey(es, (e) => e.stage ?? 'Internal')
  const projectsWorked = new Set(es.filter((e) => e.project_id).map((e) => e.project_id)).size

  // weekly trend: last 8 weeks ending at `to`
  const endWs = weekStart(to)
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(endWs, -7 * (7 - i))).filter((w) => addDays(w, 6) >= from || preset !== 'custom')
  const trend = weeks.map((w) => ({ label: fmtDate(w), value: sumH(entriesOf(u.id, w, addDays(w, 6))) }))
  const dailyTrend = preset === 'week' ? range(from, to).slice(0, 7).map((d) => ({ label: fmtDate(d), value: sumH(es.filter((e) => e.date === d)) })) : null

  const top = byProject[0]
  const insight = top && total ? `You spent ${Math.round((top.hours / total) * 100)}% of your time on ${top.key} in this period.` : null
  const weekly = trend.filter((t) => t.value > 0)
  const consistent = weekly.length >= 4 && Math.max(...weekly.map((w) => w.value)) - Math.min(...weekly.map((w) => w.value)) < 8

  return (
    <Page title="Employee Analytics" subtitle="Your work insights at a glance — effort and progress, never a score"
      actions={<Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={() => nav(`/export?from=${from}&to=${to}`)}>Export</Button>}>
      <div className="mb-4"><RangePicker preset={preset} onPreset={setPreset} from={cf || from} to={ct || to} onFrom={setCf} onTo={setCt} /></div>
      <div className="grid grid-cols-3 gap-3">
        <Stat icon={<Clock size={18} />} value={fmtH(total)} label="Total Hours" />
        <Stat icon={<FolderOpen size={18} />} value={projectsWorked} label="Projects Worked On" tone="sky" />
        <Stat icon={<BarChart3 size={18} />} value={days ? (total / days).toFixed(1) : '0'} label="Avg Hours / Day" tone="violet" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Card><div className="flex items-center gap-2 text-xs text-muted"><Star size={14} /> Most-worked project</div><div className="mt-1 truncate font-semibold">{top?.key ?? '—'}</div></Card>
        <Card><div className="flex items-center gap-2 text-xs text-muted"><Layers size={14} /> Most common stage</div><div className="mt-1 truncate font-semibold">{byStage[0]?.key ?? '—'}</div></Card>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title={dailyTrend ? 'Hours this week' : 'Hours Trend (weekly)'}><LineChart points={dailyTrend ?? trend} /></Card>
        <Card title="Project Distribution"><DonutCard data={byProject.map((p) => ({ label: p.key, value: p.hours }))} center={fmtH(total)} /></Card>
        <Card title="Stage Distribution"><DonutCard data={byStage.map((p) => ({ label: p.key, value: p.hours }))} center={`${byStage.length}`} sub="stages" /></Card>
        <Card className="border-brand-100 bg-brand-50">
          <div className="flex items-start gap-3">
            <Lightbulb className="mt-0.5 text-brand" size={20} />
            <div className="space-y-1 text-sm text-[#1f3a8a]">
              <b>Insight</b>
              <p>{insight ?? 'Log some work to see insights here.'}</p>
              {consistent && <p>You've maintained consistent work hours over the last {weekly.length} weeks.</p>}
            </div>
          </div>
        </Card>
      </div>
    </Page>
  )
}
