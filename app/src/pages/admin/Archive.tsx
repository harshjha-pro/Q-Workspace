import { useState } from 'react'
import { Download, Archive as ArchiveIcon, FileText } from 'lucide-react'
import { Button, Card, Empty, Page, Stat, Tabs, useStore } from '../../ui/kit'
import { DonutCard, HBars, LineChart } from '../../ui/charts'
import { fmtDate } from '../../lib/dates'
import { fmtH } from '../../lib/logic'
import { loadPdf } from '../../lib/export'
import type { Project } from '../../lib/types'

async function downloadReport(p: Project) {
  const { jsPDF, autoTable } = await loadPdf()
  const r = p.report!
  const doc = new jsPDF({ unit: 'pt' })
  doc.setFontSize(18); doc.setTextColor(20, 35, 94); doc.text(`Project Report: ${p.code}`, 40, 50)
  doc.setFontSize(12); doc.text(p.name, 40, 70)
  doc.setFontSize(9); doc.setTextColor(107, 117, 145)
  doc.text(`Archived ${fmtDate(p.archived_at?.slice(0, 10), true)} · Planned ${fmtDate(p.start_date, true)} – ${fmtDate(p.end_date, true)} · Generated ${fmtDate(r.generated_at.slice(0, 10), true)}`, 40, 86)
  doc.setTextColor(30, 30, 30); doc.setFontSize(10)
  doc.text(doc.splitTextToSize(r.summary, 515), 40, 106)
  autoTable(doc, { startY: 130, head: [['Allocated', 'Used', 'Remaining', 'Overrun', 'Health at archive', 'People']], body: [[`${r.allocated}h`, `${r.used}h`, `${r.remaining}h`, `${r.overrun}h`, r.health_at_archive, String(r.people)]], headStyles: { fillColor: [20, 35, 94] }, margin: { left: 40, right: 40 } })
  const y1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16
  autoTable(doc, { startY: y1, head: [['Stage', 'Hours']], body: r.by_stage.length ? r.by_stage.map((s) => [s.name, `${s.hours}h`]) : [['No data recorded', '']], headStyles: { fillColor: [36, 83, 230] }, margin: { left: 40, right: 300 } })
  autoTable(doc, { startY: y1, head: [['Employee', 'Hours']], body: r.by_employee.length ? r.by_employee.map((s) => [s.name, `${s.hours}h`]) : [['No data recorded', '']], headStyles: { fillColor: [36, 83, 230] }, margin: { left: 310, right: 40 } })
  const y2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16
  autoTable(doc, { startY: y2, head: [['Month', 'Hours']], body: r.by_month.length ? r.by_month.map((m) => [m.label, `${m.hours}h`]) : [['No data recorded', '']], headStyles: { fillColor: [36, 83, 230] }, margin: { left: 40, right: 40 } })
  const y3 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16
  autoTable(doc, { startY: y3, head: [['Date', 'Employee', 'Delivered work']], body: r.deliverables.length ? r.deliverables.map((d) => [d.date, d.employee, d.text]) : [['', '', 'No data recorded']], headStyles: { fillColor: [22, 163, 74] }, margin: { left: 40, right: 40 } })
  doc.save(`${p.code}-project-report.pdf`)
}

export default function Archive() {
  const store = useStore()
  const archived = store.all('projects').filter((p) => p.status === 'archived').sort((a, b) => (b.archived_at ?? '').localeCompare(a.archived_at ?? ''))
  const [tab, setTab] = useState<'list' | 'report'>('list')
  const [sel, setSel] = useState(archived[0]?.id ?? '')
  const p = store.get('projects', sel)
  const r = p?.report
  return (
    <Page title="Project Archive & Reports" subtitle="View archived projects and their auto-generated reports" icon={<ArchiveIcon size={22} />} back="/admin/projects">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'list', label: 'Archived Projects' }, { value: 'report', label: 'Project Report' }]} />
      {tab === 'list' ? (
        <Card pad={false}>
          {archived.length === 0 ? <Empty title="No archived projects yet" text="Archiving a project from Projects generates its report automatically." /> : archived.map((x) => (
            <div key={x.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
              <div className="min-w-0 flex-1"><div className="text-sm font-bold">{x.code} <span className="font-medium">{x.name}</span></div><div className="text-xs text-muted">Archived {fmtDate(x.archived_at?.slice(0, 10), true)} · {x.report ? `${fmtH(x.report.used)} of ${fmtH(x.report.allocated)}` : 'No report'}</div></div>
              <Button size="sm" variant="secondary" icon={<FileText size={14} />} onClick={() => { setSel(x.id); setTab('report') }}>View</Button>
            </div>
          ))}
        </Card>
      ) : !p || !r ? <Card><Empty title="Select an archived project" /></Card> : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select value={sel} onChange={(e) => setSel(e.target.value)} className="h-10 rounded-xl border border-line bg-white px-3 text-sm">{archived.map((x) => <option key={x.id} value={x.id}>{x.code} — {x.name}</option>)}</select>
            <Button size="sm" icon={<Download size={14} />} onClick={() => void downloadReport(p)}>Download Report</Button>
          </div>
          <Card title={`Project Report: ${p.code}`}>
            <p className="text-sm text-muted">{r.summary}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat icon={<FileText size={16} />} value={fmtH(r.used)} label="Total Hours" />
              <Stat icon={<FileText size={16} />} value={r.people} label="Team Members" tone="violet" />
              <Stat icon={<FileText size={16} />} value={`${Math.round((r.used / r.allocated) * 100)}%`} label="of Allocation" tone="sky" />
              <Stat icon={<FileText size={16} />} value={r.health_at_archive} label="Health at archive" tone="green" />
            </div>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Work by Stage"><DonutCard data={r.by_stage.map((s) => ({ label: s.name, value: s.hours }))} center={fmtH(r.used)} /></Card>
            <Card title="Activity Trend"><LineChart points={r.by_month.map((m) => ({ label: m.label.slice(2), value: m.hours }))} /></Card>
            <Card title="Hours by employee"><HBars data={r.by_employee.map((e) => ({ label: e.name, value: e.hours }))} /></Card>
            <Card title="Delivered work">{r.deliverables.length === 0 ? <p className="text-sm text-muted">No data recorded.</p> : r.deliverables.slice(-12).reverse().map((d, i) => <div key={i} className="border-b border-line py-1.5 text-sm last:border-0">{d.text}<div className="text-xs text-muted">{d.employee} · {fmtDate(d.date, true)}</div></div>)}</Card>
          </div>
        </div>
      )}
    </Page>
  )
}
