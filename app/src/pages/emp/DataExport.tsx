import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Info as InfoIcon } from 'lucide-react'
import { Button, Card, Field, Info, Input, Page, Segmented, useStore } from '../../ui/kit'
import { currentUser } from '../../lib/actions'
import { fmtDate, monthStart, today } from '../../lib/dates'
import { entriesOf, fmtH, projectLabel, sumH } from '../../lib/logic'
import { exportCsv, exportPdf, type Col } from '../../lib/export'
import type { WorkEntry } from '../../lib/types'

export const ENTRY_COLS: Col<WorkEntry>[] = [
  { header: 'Date', value: (e) => e.date },
  { header: 'Project', value: (e) => projectLabel(e) },
  { header: 'Stage', value: (e) => e.stage ?? 'Internal' },
  { header: 'Hours', value: (e) => e.hours },
  { header: 'Location', value: (e) => e.location },
  { header: 'Description', value: (e) => e.description },
  { header: 'Deliverable', value: (e) => e.deliverable },
]

export default function DataExport() {
  useStore()
  const u = currentUser()!
  const [sp] = useSearchParams()
  const [from, setFrom] = useState(sp.get('from') && sp.get('from')! > u.join_date ? sp.get('from')! : monthStart(today()) < u.join_date ? u.join_date : monthStart(today()))
  const [to, setTo] = useState(sp.get('to') ?? today())
  const [format, setFormat] = useState<'CSV' | 'PDF'>('CSV')
  const rows = entriesOf(u.id, from, to).sort((a, b) => a.date.localeCompare(b.date))
  const invalid = from > to || from < u.join_date

  const go = () => {
    const name = `work-${u.code}-${from}_to_${to}`
    if (format === 'CSV') exportCsv(name, ENTRY_COLS, rows)
    else exportPdf(name, `Work log — ${u.name} (${u.code})`, `${fmtDate(from, true)} – ${fmtDate(to, true)} · ${fmtH(sumH(rows))} logged`, ENTRY_COLS, rows)
  }

  return (
    <Page title="Data Export" subtitle="Export your own work data" back>
      <div className="mx-auto max-w-xl space-y-4">
        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="From" required><Input type="date" value={from} min={u.join_date} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To" required><Input type="date" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></Field>
          </div>
          {from < u.join_date && <p className="text-xs text-red-600">The range can't start before your join date ({fmtDate(u.join_date, true)}).</p>}
          <Field label="Format" required><Segmented value={format} onChange={setFormat} options={['CSV', 'PDF']} size="sm" /></Field>
        </Card>
        <Card title={`Preview (Your Data Only) · ${rows.length} entries · ${fmtH(sumH(rows))}`} pad={false}>
          <div className="scroll-thin max-h-72 overflow-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-bg text-muted"><tr>{['Date', 'Project', 'Stage', 'Hours', 'Location'].map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {rows.slice(0, 50).map((e) => (
                  <tr key={e.id} className="border-t border-line"><td className="px-3 py-2">{fmtDate(e.date)}</td><td className="px-3 py-2">{e.project_id ? projectLabel(e).split(' — ')[0] : e.category}</td><td className="px-3 py-2">{e.stage ?? '—'}</td><td className="px-3 py-2">{e.hours}</td><td className="px-3 py-2">{e.location}</td></tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="p-4 text-center text-sm text-muted">No data in the selected range.</p>}
          </div>
        </Card>
        {rows.length === 0 && !invalid && <Info tone="amber">There's nothing to export for this range — choose a range with logged work.</Info>}
        <Button size="lg" block icon={<Download size={18} />} disabled={!rows.length || invalid} onClick={go}>Export Data</Button>
        <Info icon={<InfoIcon size={15} className="mt-0.5 shrink-0" />}>Only your personal work data is exported.</Info>
      </div>
    </Page>
  )
}
